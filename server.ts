import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteOAuthSession,
  getOAuthSession,
  getRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveOAuthSession,
  type OAuthUserProfile,
} from './server/oauthHelpers.ts';
import {
  addUpdateEntry,
  claimInitialPassword,
  deleteUpdateEntry,
  getAuthSetupStatus,
  getDevDashboardSnapshot,
  getPublicSystemConfig,
  getPublishedUpdates,
  incrementRequestMetric,
  issueBearerToken,
  recordDevLogin,
  revokeBearerToken,
  toggleUpdatePublished,
  updateSystemConfig,
  verifyBearerToken,
  verifyDeveloperPassword,
} from './server/devRoomStore.ts';
import {
  buildNovaSystemInstruction,
  classifyGeminiError,
  getGeminiClient,
  resolveSafeAspectRatio,
  resolveSafeTextModel,
} from './server/geminiClient.ts';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// Lightweight in-memory rate limit for Developer Room auth attempts
const devAuthAttempts = new Map<string, { count: number; resetAt: number }>();
function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = devAuthAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    devAuthAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count += 1;
  return true;
}

function requireDevAuth(req: Request, res: Response, next: NextFunction): void {
  if (!verifyBearerToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Unauthorized developer session.' });
    return;
  }
  next();
}

// =========================================================================
// Public App Config & Published Updates
// =========================================================================
app.get('/api/public/config', (_req, res) => {
  res.json({
    config: getPublicSystemConfig(),
    updates: getPublishedUpdates(),
    oauthAvailable: Boolean(process.env['GITHUB_CLIENT_ID'] && process.env['GITHUB_CLIENT_SECRET']),
    callbackUrl: getRedirectUri('/auth/callback'),
  });
});

app.post('/api/public/ping-usage', (_req, res) => {
  incrementRequestMetric();
  res.json({ ok: true });
});

// =========================================================================
// Server-Side Gemini API Routes (uses process.env.GEMINI_API_KEY)
// =========================================================================
app.post('/api/gemini/test', async (req, res) => {
  const userKey = typeof req.headers['x-user-gemini-key'] === 'string'
    ? req.headers['x-user-gemini-key'].trim()
    : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      ok: false,
      code: 'INVALID_KEY',
      message: 'No Gemini API key configured. Add your own key in Settings > API Key or check Settings > Secrets.',
    });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );
  const start = Date.now();
  try {
    await ai.interactions.create({
      model,
      input: 'Reply with OK',
      store: false,
    });
    const latencyMs = Date.now() - start;
    res.json({
      ok: true,
      model,
      latencyMs,
      message: `Connected to Google Gemini (${model}) via server in ${latencyMs}ms.`,
    });
  } catch (err) {
    const info = classifyGeminiError(err);
    res.status(info.status).json({
      ok: false,
      code: info.code,
      message: info.message,
      latencyMs: Date.now() - start,
    });
  }
});

app.post('/api/gemini/chat/stream', async (req, res) => {
  const userKey = typeof req.headers['x-user-gemini-key'] === 'string'
    ? req.headers['x-user-gemini-key'].trim()
    : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      code: 'INVALID_KEY',
      message: 'No Gemini API key configured. Add your own key in Settings > API Key or check Settings > Secrets.',
    });
    return;
  }

  const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const validMessages = rawMessages
    .filter(
      (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
        typeof (m as { content?: unknown }).content === 'string' &&
        (m as { content: string }).content.trim().length > 0,
    )
    .slice(-40);

  if (validMessages.length === 0) {
    res.status(400).json({ code: 'MODEL_ERROR', message: 'At least one message is required.' });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );
  const publicCfg = getPublicSystemConfig();
  const systemInstruction = buildNovaSystemInstruction(
    publicCfg.developerName,
    publicCfg.systemPromptOverride,
  );

  // Format conversation history for stateless Interactions API
  const inputPayload =
    validMessages.length === 1
      ? validMessages[0].content.slice(0, 16000)
      : validMessages.map((m: { role: 'user' | 'assistant'; content: string }) => ({
          type: (m.role === 'assistant' ? 'model_output' : 'user_input') as
            | 'model_output'
            | 'user_input',
          content: [{ type: 'text' as const, text: m.content.slice(0, 16000) }],
        }));

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  try {
    incrementRequestMetric();
    const stream = await ai.interactions.create({
      model,
      input: inputPayload,
      system_instruction: systemInstruction,
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (clientClosed) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    if (!clientClosed) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (err) {
    const info = classifyGeminiError(err);
    if (info.status >= 500) {
      console.error(`Server Gemini stream error (${info.status} ${info.code}): ${info.message}`);
    } else {
      console.warn(`Server Gemini stream warning (${info.status} ${info.code}): ${info.message}`);
    }
    if (!clientClosed) {
      res.write(
        `data: ${JSON.stringify({ error: { code: info.code, message: info.message } })}\n\n`,
      );
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

app.post('/api/gemini/rewrite', async (req, res) => {
  const userKey = typeof req.headers['x-user-gemini-key'] === 'string'
    ? req.headers['x-user-gemini-key'].trim()
    : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      code: 'INVALID_KEY',
      message: 'No Gemini API key configured. Add your own key in Settings > API Key or check Settings > Secrets.',
    });
    return;
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 10000) : '';
  if (!text) {
    res.status(400).json({ code: 'MODEL_ERROR', message: 'Text to rewrite is required.' });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );

  try {
    incrementRequestMetric();
    const result = await ai.interactions.create({
      model,
      input: text,
      system_instruction:
        'Rewrite the provided message in a noticeably warmer, positive, encouraging, and supportive tone while strictly preserving its core meaning, facts, and structure (including code blocks if present). ALWAYS reply in the EXACT same language as the input message. Output ONLY the rewritten message with no preamble or quotes.',
      store: false,
    });

    const rewritten = (result.output_text || '').trim();
    if (!rewritten) {
      res.status(502).json({ code: 'MODEL_ERROR', message: 'Could not generate a rewritten version.' });
      return;
    }

    res.json({ rewritten });
  } catch (err) {
    const info = classifyGeminiError(err);
    res.status(info.status).json({ code: info.code, message: info.message });
  }
});

app.post('/api/gemini/image', async (req, res) => {
  const userKey = typeof req.headers['x-user-gemini-key'] === 'string'
    ? req.headers['x-user-gemini-key'].trim()
    : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      code: 'INVALID_KEY',
      message: 'No Gemini API key configured. Add your own key in Settings > API Key or check Settings > Secrets.',
    });
    return;
  }

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 2000) : '';
  if (!prompt) {
    res.status(400).json({ code: 'MODEL_ERROR', message: 'Image prompt is required.' });
    return;
  }

  const aspectRatio = resolveSafeAspectRatio(
    typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : undefined,
  );
  const imageModel = 'gemini-3.1-flash-lite-image';

  try {
    incrementRequestMetric();
    const interaction = await ai.interactions.create({
      model: imageModel,
      input: prompt,
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio as
          | '1:1'
          | '2:3'
          | '3:2'
          | '3:4'
          | '4:3'
          | '4:5'
          | '5:4'
          | '9:16'
          | '16:9'
          | '21:9',
      },
      store: false,
    });

    const img = interaction.output_image;
    if (!img?.data) {
      res.status(502).json({
        code: 'MODEL_ERROR',
        message: 'The image model did not return image bytes. Try refining your prompt.',
      });
      return;
    }

    const mimeType = img.mime_type || 'image/png';
    res.json({
      dataUrl: `data:${mimeType};base64,${img.data}`,
      modelUsed: imageModel,
    });
  } catch (err) {
    const info = classifyGeminiError(err);
    if (info.status >= 500) {
      console.error(`Server Gemini image error (${info.status} ${info.code}): ${info.message}`);
    } else {
      console.warn(`Server Gemini image warning (${info.status} ${info.code}): ${info.message}`);
    }
    res.status(info.status).json({
      code: info.code,
      message: info.message,
    });
  }
});

// =========================================================================
// OAuth 2.0 Routes (GitHub Popup Flow)
// =========================================================================
app.get('/api/auth/url', (_req, res) => {
  const clientId = process.env['GITHUB_CLIENT_ID'];
  const clientSecret = process.env['GITHUB_CLIENT_SECRET'];
  if (!clientId || !clientSecret) {
    res.status(503).json({
      error: 'OAuth 2.0 is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Settings > Secrets, or continue as Guest.',
      notConfigured: true,
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: 'read:user user:email',
    state,
  });
  res.json({ url: `${GITHUB_AUTHORIZE_URL}?${params.toString()}` });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
    return;
  }

  try {
    const tokenResp = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env['GITHUB_CLIENT_ID'] || '',
        client_secret: process.env['GITHUB_CLIENT_SECRET'] || '',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as { access_token?: string; error?: string };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error || 'Token exchange failed');
    }

    const userResp = await fetch(GITHUB_USER_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Nova-Chat',
      },
    });

    let profile: OAuthUserProfile = {
      id: `gh-${crypto.randomBytes(4).toString('hex')}`,
      name: 'GitHub User',
      login: 'user',
      provider: 'github',
    };

    if (userResp.ok) {
      const userData = (await userResp.json()) as {
        id?: number;
        name?: string | null;
        login?: string;
        avatar_url?: string;
        email?: string | null;
      };
      profile = {
        id: String(userData.id ?? profile.id),
        name: userData.name || userData.login || 'GitHub User',
        login: userData.login || 'user',
        avatarUrl: typeof userData.avatar_url === 'string' && userData.avatar_url.startsWith('https://')
          ? userData.avatar_url
          : undefined,
        email: typeof userData.email === 'string' ? userData.email : undefined,
        provider: 'github',
      };
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveOAuthSession(sessionId, tokenData.access_token, profile);
    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Token exchange failed'));
  }
});

app.get('/api/auth/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getOAuthSession(sid);
  if (!session) {
    res.json({ connected: false, profile: null });
    return;
  }
  res.json({ connected: true, profile: session.profile });
});

app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteOAuthSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// =========================================================================
// Developer Room Routes (Server-side scrypt auth + Bearer token in memory)
// =========================================================================
app.get('/api/dev/status', (_req, res) => {
  res.json(getAuthSetupStatus());
});

app.post('/api/dev/setup', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkAuthRateLimit(ip)) {
    res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = claimInitialPassword(password);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true, token: result.token });
});

app.post('/api/dev/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkAuthRateLimit(ip)) {
    res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!verifyDeveloperPassword(password)) {
    res.status(401).json({ error: 'Incorrect Developer Room password.' });
    return;
  }
  recordDevLogin();
  res.json({ ok: true, token: issueBearerToken() });
});

app.post('/api/dev/logout', (req, res) => {
  revokeBearerToken(req.headers.authorization);
  res.json({ ok: true });
});

app.get('/api/dev/dashboard', requireDevAuth, (_req, res) => {
  res.json(getDevDashboardSnapshot());
});

app.patch('/api/dev/config', requireDevAuth, (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const updated = updateSystemConfig(body);
  res.json({ ok: true, config: updated });
});

app.post('/api/dev/updates', requireDevAuth, (req, res) => {
  const version = typeof req.body?.version === 'string' ? req.body.version : '';
  const title = typeof req.body?.title === 'string' ? req.body.title : '';
  const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';
  const category = req.body?.category;
  const published = Boolean(req.body?.published ?? true);

  if (!title.trim() || !notes.trim()) {
    res.status(400).json({ error: 'Title and notes are required.' });
    return;
  }

  const entry = addUpdateEntry({ version, title, notes, category, published });
  res.json({ ok: true, entry });
});

app.patch('/api/dev/updates/:id', requireDevAuth, (req, res) => {
  const id = String(req.params['id'] || '');
  const published = Boolean(req.body?.published);
  const updated = toggleUpdatePublished(id, published);
  if (!updated) {
    res.status(404).json({ error: 'Update entry not found.' });
    return;
  }
  res.json({ ok: true, entry: updated });
});

app.delete('/api/dev/updates/:id', requireDevAuth, (req, res) => {
  const id = String(req.params['id'] || '');
  const ok = deleteUpdateEntry(id);
  if (!ok) {
    res.status(404).json({ error: 'Update entry not found.' });
    return;
  }
  res.json({ ok: true });
});

// =========================================================================
// Start Express + Vite Middleware Server on Port 3000
// =========================================================================
async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  const publicDir = path.resolve(process.env['NODE_ENV'] === 'production' ? 'dist' : 'public');

  // Explicit PWA headers for PWABuilder & Android APK compatibility
  app.get('/manifest.json', (_req, res) => {
    res.type('application/manifest+json');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(publicDir, 'manifest.json'));
  });
  app.get('/sw.js', (_req, res) => {
    res.type('application/javascript');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(publicDir, 'sw.js'));
  });

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.listen(port, '0.0.0.0', () => {
    console.log(`Nova Chat server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
