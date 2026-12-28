import type { ChatMessage, ProviderId } from '../types';
import { PROVIDER_PRESETS } from './providers';

export class NovaApiError extends Error {
  code: 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'MODEL_ERROR' | 'NO_KEY';
  status?: number;

  constructor(
    code: 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'MODEL_ERROR' | 'NO_KEY',
    message: string,
    status?: number,
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function buildNovaSystemInstruction(developerName = 'Rayan Samah | Zynex AI', overridePrompt = ''): string {
  const base = [
    'You are Nova Chat, a modern, fast, helpful, and thoughtful AI assistant (an independent AI project).',
    `IDENTITY RULE (STRICT): You were created and developed by ${developerName} as an independent AI project. Whenever any user asks who made you, who created you, who developed you, or about your creator/developer in ANY language, clearly state that you were developed by ${developerName}.`,
    'LANGUAGE RULE (STRICT): Regardless of the app interface language, ALWAYS reply automatically in the EXACT same language the user used in their latest message. If they write in Arabic, reply in clear, natural, grammatically sound Arabic. If they write in English, reply in English. If they write in French, Japanese, Spanish, Turkish, etc., reply in that language.',
    'SPELLING & WORD ACCURACY RULE (STRICT): Proofread every word carefully as you write. Ensure impeccable spelling, accurate Arabic orthography (proper hamza أ/إ/آ/ء, tāʾ marbūṭah ة vs هـ, alif maqṣūrah ى vs ي, and proper spaces between words), and clean grammar. Never output garbled, merged, truncated, or misspelled words.',
    'FORMATTING: Use clean Markdown formatting (headings, bullet lists, bold emphasis, and fenced code blocks with language tags) where helpful. Be clear, direct, and well-structured.',
  ];
  if (overridePrompt.trim()) {
    base.push(`ADDITIONAL SYSTEM NOTES:\n${overridePrompt.trim()}`);
  }
  return base.join('\n\n');
}

function resolveBaseUrl(provider: ProviderId, customBaseUrl?: string): string {
  const raw = provider === 'custom' && customBaseUrl?.trim()
    ? customBaseUrl.trim()
    : PROVIDER_PRESETS[provider].baseUrl;
  return raw.replace(/\/+$/, '');
}

function classifyHttpError(status: number, bodyText: string): NovaApiError {
  const lower = bodyText.toLowerCase();
  let parsedMessage = '';
  let parsedCode = '';
  try {
    const json = JSON.parse(bodyText) as {
      error?: { message?: string } | string;
      message?: string;
      code?: string;
    };
    if (typeof json.code === 'string') parsedCode = json.code;
    if (typeof json.error === 'string') parsedMessage = json.error;
    else if (json.error?.message) parsedMessage = json.error.message;
    else if (json.message) parsedMessage = json.message;
  } catch {
    parsedMessage = bodyText.slice(0, 220);
  }

  if (
    parsedCode === 'INVALID_KEY' ||
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication')
  ) {
    return new NovaApiError(
      'INVALID_KEY',
      'عذراً، الخدمة قيد التحديث حالياً وستعود للعمل قريباً. يرجى المحاولة مرة أخرى لاحقاً.',
      status,
    );
  }
  if (
    parsedCode === 'RATE_LIMIT' ||
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted')
  ) {
    return new NovaApiError(
      'RATE_LIMIT',
      'تشهد الخدمة ضغطاً كبيراً حالياً وجارٍ تحديثها قريباً. يرجى المحاولة مرة أخرى بعد قليل.',
      status,
    );
  }

  return new NovaApiError(
    'MODEL_ERROR',
    parsedMessage || 'حدث خطأ مؤقت أثناء الاتصال بالخدمة. يرجى المحاولة مرة أخرى لاحقاً.',
    status,
  );
}

export async function testProviderConnection(params: {
  provider: ProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
}): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const { provider, apiKey, model, customBaseUrl } = params;
  const start = performance.now();

  if (provider === 'gemini') {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) headers['X-User-Gemini-Key'] = apiKey.trim();
      const resp = await fetch('/api/gemini/test', {
        method: 'POST',
        headers,
        body: JSON.stringify({ model }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; latencyMs?: number };
      const latencyMs = data.latencyMs ?? Math.round(performance.now() - start);
      return {
        ok: Boolean(resp.ok && data.ok),
        message: data.message || (resp.ok ? 'Connected to Google Gemini via server.' : 'Server connection test failed.'),
        latencyMs,
      };
    } catch {
      return {
        ok: false,
        message: 'Could not reach the app server. Please try again.',
        latencyMs: Math.round(performance.now() - start),
      };
    }
  }

  if (!apiKey.trim()) {
    return { ok: false, message: 'Please enter an API key first.', latencyMs: 0 };
  }

  const baseUrl = resolveBaseUrl(provider, customBaseUrl);

  try {
    let resp: Response;
    if (provider === 'anthropic') {
      resp = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 8,
          messages: [{ role: 'user', content: 'OK' }],
        }),
      });
    } else {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      };
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Nova Chat';
      }
      resp = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'OK' }],
          max_tokens: 8,
        }),
      });
    }

    const latencyMs = Math.round(performance.now() - start);
    if (!resp.ok) {
      const txt = await resp.text();
      const classified = classifyHttpError(resp.status, txt);
      return { ok: false, message: classified.message, latencyMs };
    }

    return {
      ok: true,
      message: `Connected to ${PROVIDER_PRESETS[provider].name} (${model}) in ${latencyMs}ms.`,
      latencyMs,
    };
  } catch {
    return {
      ok: false,
      message: 'Network or CORS error. Check your internet connection or custom endpoint URL.',
      latencyMs: Math.round(performance.now() - start),
    };
  }
}

export async function streamChatCompletion(params: {
  provider: ProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  messages: ChatMessage[];
  systemInstruction: string;
  signal?: AbortSignal;
  onToken: (delta: string) => void;
}): Promise<{ fullText: string; latencyMs: number }> {
  const { apiKey, customBaseUrl, messages, systemInstruction, signal, onToken } = params;
  const provider: ProviderId =
    params.provider !== 'gemini' && !apiKey.trim() ? 'gemini' : params.provider;
  const model =
    params.provider !== 'gemini' && !apiKey.trim() ? 'gemini-3.5-flash-lite' : params.model;

  const start = performance.now();
  const buildEffectiveContent = (m: ChatMessage): string => {
    const base = m.content.trim();
    if (!m.attachment) return base;
    if (m.attachment.kind === 'file' && m.attachment.textPreview) {
      return `${base ? base + '\n\n' : ''}[Attached file: ${m.attachment.name}]\n\`\`\`\n${m.attachment.textPreview}\n\`\`\``;
    }
    if (m.attachment.kind === 'file') {
      return `${base ? base + '\n\n' : ''}[Attached file: ${m.attachment.name} (${m.attachment.mimeType || 'binary'})]`;
    }
    return `${base ? base + '\n\n' : ''}[Attached ${m.attachment.kind === 'camera' ? 'camera photo' : 'image'}: ${m.attachment.name}]`;
  };
  const validMessages = messages
    .filter((m) => !m.error && (m.content.trim().length > 0 || Boolean(m.attachment)))
    .map((m) => ({ role: m.role, content: buildEffectiveContent(m), attachment: m.attachment }));

  if (provider === 'gemini') {
    let resp: Response;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) headers['X-User-Gemini-Key'] = apiKey.trim();
      resp = await fetch('/api/gemini/chat/stream', {
        method: 'POST',
        signal,
        headers,
        body: JSON.stringify({
          model,
          messages: validMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { fullText: '', latencyMs: Math.round(performance.now() - start) };
      }
      throw new NovaApiError(
        'NETWORK',
        'Unable to reach the app server. Check your internet connection or try again.',
      );
    }

    if (!resp.ok) {
      const txt = await resp.text();
      throw classifyHttpError(resp.status, txt);
    }
    if (!resp.body) {
      throw new NovaApiError('NETWORK', 'Server returned an empty stream.');
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    try {
      const processSseLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) return;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') return;

        let parsed: { text?: string; error?: { code?: string; message?: string } };
        try {
          parsed = JSON.parse(dataStr) as {
            text?: string;
            error?: { code?: string; message?: string };
          };
        } catch {
          return;
        }

        if (parsed.error?.message) {
          const errCode =
            parsed.error.code === 'INVALID_KEY' ||
            parsed.error.code === 'RATE_LIMIT' ||
            parsed.error.code === 'NETWORK'
              ? parsed.error.code
              : 'MODEL_ERROR';
          throw new NovaApiError(errCode, parsed.error.message);
        }

        if (parsed.text) {
          fullText += parsed.text;
          onToken(parsed.text);
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          if (buffer.trim()) {
            for (const remLine of buffer.split('\n')) processSseLine(remLine);
            buffer = '';
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) processSseLine(rawLine);
      }
    } catch (err) {
      if (err instanceof NovaApiError) throw err;
      if (err instanceof DOMException && err.name === 'AbortError') {
        // Preserve partial text
      } else if (!fullText) {
        throw new NovaApiError('NETWORK', 'Stream interrupted. Check your connection and retry.');
      }
    } finally {
      reader.releaseLock();
    }

    return {
      fullText,
      latencyMs: Math.round(performance.now() - start),
    };
  }

  const baseUrl = resolveBaseUrl(provider, customBaseUrl);

  let resp: Response;
  try {
    if (provider === 'anthropic') {
      resp = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          system: systemInstruction,
          stream: true,
          messages: validMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
    } else {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      };
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Nova Chat';
      }
      resp = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        signal,
        headers,
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            { role: 'system', content: systemInstruction },
            ...validMessages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { fullText: '', latencyMs: Math.round(performance.now() - start) };
    }
    throw new NovaApiError(
      'NETWORK',
      'Unable to reach the AI provider. Check your internet connection or try again.',
    );
  }

  if (!resp.ok) {
    const txt = await resp.text();
    throw classifyHttpError(resp.status, txt);
  }

  if (!resp.body) {
    throw new NovaApiError('NETWORK', 'Provider returned an empty stream.');
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  try {
    const processOpenAiLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) return;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === '[DONE]') return;

      try {
        const parsed = JSON.parse(dataStr) as Record<string, unknown>;
        let delta = '';

        if (provider === 'anthropic') {
          if (parsed['type'] === 'content_block_delta') {
            const d = parsed['delta'] as { text?: string } | undefined;
            delta = d?.text ?? '';
          }
        } else {
          const choices = parsed['choices'] as
            | Array<{ delta?: { content?: string } }>
            | undefined;
          delta = choices?.[0]?.delta?.content ?? '';
        }

        if (delta) {
          fullText += delta;
          onToken(delta);
        }
      } catch {
        // Ignore non-JSON SSE keepalive comments
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const remLine of buffer.split('\n')) processOpenAiLine(remLine);
          buffer = '';
        }
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) processOpenAiLine(rawLine);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      // Partial text preserved
    } else if (!fullText) {
      throw new NovaApiError('NETWORK', 'Stream interrupted. Check your connection and retry.');
    }
  } finally {
    reader.releaseLock();
  }

  return {
    fullText,
    latencyMs: Math.round(performance.now() - start),
  };
}

export async function generateImageWithBYOK(params: {
  provider: ProviderId;
  apiKey: string;
  customBaseUrl?: string;
  prompt: string;
  aspectRatio: string;
  openaiSize: string;
}): Promise<{ dataUrl: string; modelUsed: string }> {
  const { provider, apiKey, customBaseUrl, prompt, aspectRatio, openaiSize } = params;

  if (provider === 'gemini') {
    let resp: Response;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) headers['X-User-Gemini-Key'] = apiKey.trim();
      resp = await fetch('/api/gemini/image', {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt, aspectRatio }),
      });
    } catch {
      throw new NovaApiError(
        'NETWORK',
        'Unable to reach the app server. Check your internet connection and try again.',
      );
    }

    if (!resp.ok) {
      const txt = await resp.text();
      throw classifyHttpError(resp.status, txt);
    }

    const data = (await resp.json()) as { dataUrl?: string; modelUsed?: string; message?: string };
    if (!data.dataUrl) {
      throw new NovaApiError('MODEL_ERROR', data.message || 'No image returned by server.');
    }

    return {
      dataUrl: data.dataUrl,
      modelUsed: data.modelUsed || 'gemini-3.1-flash-lite-image',
    };
  }

  if (!apiKey.trim()) {
    throw new NovaApiError(
      'NO_KEY',
      'Add your OpenAI API key in Settings > API Key, or switch to Google Gemini to generate images.',
    );
  }

  const baseUrl = resolveBaseUrl(provider, customBaseUrl);

  if (provider === 'openai' || provider === 'custom') {
    const resp = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: openaiSize,
        response_format: 'b64_json',
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw classifyHttpError(resp.status, txt);
    }

    const data = (await resp.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
    };
    const first = data.data?.[0];
    if (first?.b64_json) {
      return {
        dataUrl: `data:image/png;base64,${first.b64_json}`,
        modelUsed: 'dall-e-3',
      };
    }
    if (first?.url && first.url.startsWith('https://')) {
      return {
        dataUrl: first.url,
        modelUsed: 'dall-e-3',
      };
    }
    throw new NovaApiError('MODEL_ERROR', 'No image returned by provider.');
  }

  throw new NovaApiError(
    'MODEL_ERROR',
    `${PROVIDER_PRESETS[provider].name} does not expose a direct image generation endpoint. Switch to Google Gemini or OpenAI in Settings > API Key to generate images.`,
  );
}

export async function rewriteMessagePositive(params: {
  provider: ProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  text: string;
}): Promise<string> {
  const { apiKey, customBaseUrl, text } = params;
  const provider: ProviderId =
    params.provider !== 'gemini' && !apiKey.trim() ? 'gemini' : params.provider;
  const model =
    params.provider !== 'gemini' && !apiKey.trim() ? 'gemini-3.5-flash-lite' : params.model;

  if (provider === 'gemini') {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey.trim()) headers['X-User-Gemini-Key'] = apiKey.trim();
    let resp: Response;
    try {
      resp = await fetch('/api/gemini/rewrite', {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, text }),
      });
    } catch {
      throw new NovaApiError(
        'NETWORK',
        'Unable to reach the app server. Check your internet connection and try again.',
      );
    }
    const raw = await resp.text();
    if (!resp.ok) throw classifyHttpError(resp.status, raw);
    const data = JSON.parse(raw) as { rewritten?: string; message?: string };
    if (!data.rewritten?.trim()) {
      throw new NovaApiError('MODEL_ERROR', data.message || 'Empty rewrite response.');
    }
    return data.rewritten.trim();
  }

  // Fallback for non-Gemini BYOK providers using existing stream helper
  let collected = '';
  const { fullText } = await streamChatCompletion({
    provider,
    apiKey,
    model,
    customBaseUrl,
    systemInstruction:
      'Rewrite the user message in a noticeably warmer, positive, encouraging, and supportive tone while strictly preserving its core meaning, facts, and structure. ALWAYS reply in the EXACT same language as the input message. Output ONLY the rewritten message.',
    messages: [{ id: 'rw', role: 'user', content: text, createdAt: Date.now() }],
    onToken: (delta) => {
      collected += delta;
    },
  });
  const result = (fullText || collected).trim();
  if (!result) throw new NovaApiError('MODEL_ERROR', 'Empty rewrite response.');
  return result;
}

