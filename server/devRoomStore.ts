import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface SystemConfig {
  dailyMessageLimit: number;
  dailyVoiceLimit: number;
  dailyVoiceSecondsLimit: number;
  dailyMediaLimit: number;
  enableImageGeneration: boolean;
  welcomeHeadline: string;
  welcomeSubtitle: string;
  developerName: string;
  maintenanceMode: boolean;
  defaultProvider: 'gemini' | 'openai' | 'openrouter' | 'groq' | 'deepseek' | 'mistral' | 'anthropic' | 'custom';
  systemPromptOverride: string;
  allowGuestMode: boolean;
}

export interface UpdateLogEntry {
  id: string;
  version: string;
  title: string;
  notes: string;
  category: 'feature' | 'security' | 'performance' | 'fix';
  published: boolean;
  createdAt: string;
}

export interface ServerStats {
  totalRequestsLogged: number;
  totalDevLogins: number;
  lastDevLoginAt: string | null;
  startedAt: string;
}

interface PersistedDevState {
  adminPasswordSalt?: string;
  adminPasswordHash?: string;
  claimedAt?: string;
  systemConfig: SystemConfig;
  updates: UpdateLogEntry[];
  stats: ServerStats;
}

interface BearerSession {
  tokenHash: string;
  expiresAt: number;
  createdAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'nova-dev-room.json');
const DEV_SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_DEV_SESSIONS = 20;

const DEFAULT_CONFIG: SystemConfig = {
  dailyMessageLimit: Number(process.env['DAILY_MESSAGE_LIMIT']) || 20,
  dailyVoiceLimit: Number(process.env['DAILY_VOICE_LIMIT']) || 5,
  dailyVoiceSecondsLimit: Number(process.env['DAILY_VOICE_SECONDS']) || 180,
  dailyMediaLimit: Number(process.env['DAILY_MEDIA_LIMIT']) || 4,
  enableImageGeneration: String(process.env['ENABLE_IMAGE_GENERATION'] ?? 'false').toLowerCase() === 'true',
  welcomeHeadline: 'How can Nova Chat help you today?',
  welcomeSubtitle: 'Fast, private AI conversations and voice chat in any language.',
  developerName: 'Rayan Samah | Zynex AI',
  maintenanceMode: false,
  defaultProvider: 'gemini',
  systemPromptOverride: '',
  allowGuestMode: true,
};

const DEFAULT_UPDATES: UpdateLogEntry[] = [
  {
    id: 'upd-120',
    version: '1.2.0',
    title: '20 Daily Messages Limit, Global Languages & Face-Verified Developer Room',
    notes: 'Set a strict daily limit of 20 messages per day per user (with a 10-second cooldown and automatic midnight reset). Default language is English with 80+ world languages in Settings and a live camera Face-Verified Developer Room protected by a Master Setup PIN.',
    category: 'feature',
    published: true,
    createdAt: '2026-12-27T04:00:00.000Z',
  },
  {
    id: 'upd-100',
    version: '1.0.0',
    title: 'Initial Nova Chat Release',
    notes: 'Launched deep dark mode chat interface with instant streaming, safe Markdown rendering, multi-language support (70+ languages with RTL), local encrypted BYOK storage, image generation studio, biometric lock, and Developer Room.',
    category: 'feature',
    published: true,
    createdAt: '2026-12-27T00:00:00.000Z',
  },
  {
    id: 'upd-101',
    version: '1.0.1',
    title: 'Device-Encrypted Single API Key',
    notes: 'AES-GCM 256-bit Web Crypto encryption with non-extractable keys in IndexedDB keeps BYOK API keys strictly on the user device with zero intermediary proxying.',
    category: 'security',
    published: true,
    createdAt: '2026-12-27T01:00:00.000Z',
  },
];

const globalDev = globalThis as typeof globalThis & {
  __novaDevSessions?: Map<string, BearerSession>;
  __novaDevState?: PersistedDevState;
};

const devSessions = (globalDev.__novaDevSessions ??= new Map());

function ensureSafeDataPath(target: string): void {
  const base = path.resolve(process.cwd()) + path.sep;
  const resolved = path.resolve(target);
  if (!resolved.startsWith(base)) {
    throw new Error('Unsafe storage path');
  }
}

function loadState(): PersistedDevState {
  if (globalDev.__novaDevState) return globalDev.__novaDevState;
  ensureSafeDataPath(DATA_FILE);

  const fallback: PersistedDevState = {
    systemConfig: { ...DEFAULT_CONFIG },
    updates: [...DEFAULT_UPDATES],
    stats: {
      totalRequestsLogged: 0,
      totalDevLogins: 0,
      lastDevLoginAt: null,
      startedAt: new Date().toISOString(),
    },
  };

  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<PersistedDevState>;
      const merged: PersistedDevState = {
        adminPasswordSalt: typeof raw.adminPasswordSalt === 'string' ? raw.adminPasswordSalt : undefined,
        adminPasswordHash: typeof raw.adminPasswordHash === 'string' ? raw.adminPasswordHash : undefined,
        claimedAt: typeof raw.claimedAt === 'string' ? raw.claimedAt : undefined,
        systemConfig: {
          ...DEFAULT_CONFIG,
          ...(raw.systemConfig || {}),
          developerName:
            !raw.systemConfig?.developerName || raw.systemConfig.developerName.trim() === 'Rayan Samah'
              ? DEFAULT_CONFIG.developerName
              : raw.systemConfig.developerName,
        },
        updates: Array.isArray(raw.updates) ? raw.updates : [...DEFAULT_UPDATES],
        stats: {
          ...fallback.stats,
          ...(raw.stats || {}),
        },
      };
      globalDev.__novaDevState = merged;
      return merged;
    }
  } catch (err) {
    console.warn('Could not read dev room state, using defaults:', err);
  }

  globalDev.__novaDevState = fallback;
  return fallback;
}

function persistState(state: PersistedDevState): void {
  ensureSafeDataPath(DATA_DIR);
  ensureSafeDataPath(DATA_FILE);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
  } catch (err) {
    console.warn('Could not persist dev room state to disk:', err);
  }
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  return bufA.length === bufB.length && bufA.length > 0 && crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPassword(): string {
  const val = process.env['DEVELOPER_ROOM_PASSWORD'];
  return typeof val === 'string' ? val.trim() : '';
}

export function getAuthSetupStatus(): {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsSetup: boolean;
} {
  const envPw = getEnvPassword();
  const state = loadState();
  const configuredViaEnv = envPw.length > 0;
  const claimed = Boolean(state.adminPasswordSalt && state.adminPasswordHash);
  return {
    configuredViaEnv,
    claimed,
    needsSetup: !configuredViaEnv && !claimed,
  };
}

export function claimInitialPassword(password: string): { ok: true; token: string } | { ok: false; error: string } {
  const status = getAuthSetupStatus();
  if (!status.needsSetup) {
    return { ok: false, error: 'Developer Room password is already configured.' };
  }
  const trimmed = password.trim();
  if (trimmed.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const state = loadState();
  const saltHex = crypto.randomBytes(16).toString('hex');
  state.adminPasswordSalt = saltHex;
  state.adminPasswordHash = hashPassword(trimmed, saltHex);
  state.claimedAt = new Date().toISOString();
  state.stats.totalDevLogins += 1;
  state.stats.lastDevLoginAt = new Date().toISOString();
  persistState(state);

  return { ok: true, token: issueBearerToken() };
}

export function verifyDeveloperPassword(password: string): boolean {
  if (!password || typeof password !== 'string') return false;
  const envPw = getEnvPassword();
  if (envPw.length > 0) {
    const a = crypto.createHash('sha256').update(password, 'utf8').digest();
    const b = crypto.createHash('sha256').update(envPw, 'utf8').digest();
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const state = loadState();
  if (!state.adminPasswordSalt || !state.adminPasswordHash) return false;
  const computed = hashPassword(password, state.adminPasswordSalt);
  return safeEqualHex(computed, state.adminPasswordHash);
}

export function issueBearerToken(): string {
  const now = Date.now();
  for (const [key, session] of devSessions.entries()) {
    if (session.expiresAt <= now) devSessions.delete(key);
  }
  while (devSessions.size >= MAX_DEV_SESSIONS) {
    const oldest = devSessions.keys().next().value;
    if (!oldest) break;
    devSessions.delete(oldest);
  }
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  devSessions.set(tokenHash, {
    tokenHash,
    expiresAt: now + DEV_SESSION_TTL_MS,
    createdAt: new Date().toISOString(),
  });
  return rawToken;
}

export function verifyBearerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return false;
  const tokenHash = hashToken(rawToken);
  const session = devSessions.get(tokenHash);
  if (!session) return false;
  if (session.expiresAt <= Date.now()) {
    devSessions.delete(tokenHash);
    return false;
  }
  return true;
}

export function revokeBearerToken(authHeader: string | undefined): void {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return;
  devSessions.delete(hashToken(rawToken));
}

export function recordDevLogin(): void {
  const state = loadState();
  state.stats.totalDevLogins += 1;
  state.stats.lastDevLoginAt = new Date().toISOString();
  persistState(state);
}

export function incrementRequestMetric(): void {
  const state = loadState();
  state.stats.totalRequestsLogged += 1;
}

export function getPublicSystemConfig(): SystemConfig {
  return { ...loadState().systemConfig };
}

export function getPublishedUpdates(): UpdateLogEntry[] {
  return loadState().updates.filter((u) => u.published);
}

export function getDevDashboardSnapshot() {
  const state = loadState();
  return {
    systemConfig: { ...state.systemConfig },
    updates: [...state.updates],
    stats: { ...state.stats },
    authStatus: getAuthSetupStatus(),
    envSummary: {
      githubOAuthConfigured: Boolean(process.env['GITHUB_CLIENT_ID'] && process.env['GITHUB_CLIENT_SECRET']),
      devPasswordFromEnv: getEnvPassword().length > 0,
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      appUrlConfigured: Boolean(process.env['APP_URL']),
    },
  };
}

export function updateSystemConfig(patch: Partial<SystemConfig>): SystemConfig {
  const state = loadState();
  const next = { ...state.systemConfig };

  if (typeof patch.dailyMessageLimit === 'number' && Number.isFinite(patch.dailyMessageLimit)) {
    next.dailyMessageLimit = Math.max(1, Math.min(1000, Math.floor(patch.dailyMessageLimit)));
  }
  if (typeof patch.dailyVoiceLimit === 'number' && Number.isFinite(patch.dailyVoiceLimit)) {
    next.dailyVoiceLimit = Math.max(1, Math.min(100, Math.floor(patch.dailyVoiceLimit)));
  }
  if (typeof patch.dailyVoiceSecondsLimit === 'number' && Number.isFinite(patch.dailyVoiceSecondsLimit)) {
    next.dailyVoiceSecondsLimit = Math.max(30, Math.min(3600, Math.floor(patch.dailyVoiceSecondsLimit)));
  }
  if (typeof patch.dailyMediaLimit === 'number' && Number.isFinite(patch.dailyMediaLimit)) {
    next.dailyMediaLimit = Math.max(1, Math.min(100, Math.floor(patch.dailyMediaLimit)));
  }
  if (typeof patch.enableImageGeneration === 'boolean') {
    next.enableImageGeneration = patch.enableImageGeneration;
  }
  if (typeof patch.welcomeHeadline === 'string' && patch.welcomeHeadline.trim().length > 0) {
    next.welcomeHeadline = patch.welcomeHeadline.trim().slice(0, 140);
  }
  if (typeof patch.welcomeSubtitle === 'string') {
    next.welcomeSubtitle = patch.welcomeSubtitle.trim().slice(0, 280);
  }
  if (typeof patch.developerName === 'string' && patch.developerName.trim().length > 0) {
    next.developerName = patch.developerName.trim().slice(0, 80);
  }
  if (typeof patch.maintenanceMode === 'boolean') {
    next.maintenanceMode = patch.maintenanceMode;
  }
  if (typeof patch.allowGuestMode === 'boolean') {
    next.allowGuestMode = patch.allowGuestMode;
  }
  if (typeof patch.systemPromptOverride === 'string') {
    next.systemPromptOverride = patch.systemPromptOverride.slice(0, 2000);
  }
  const allowedProviders: SystemConfig['defaultProvider'][] = [
    'gemini', 'openai', 'openrouter', 'groq', 'deepseek', 'mistral', 'anthropic', 'custom',
  ];
  if (patch.defaultProvider && allowedProviders.includes(patch.defaultProvider)) {
    next.defaultProvider = patch.defaultProvider;
  }

  state.systemConfig = next;
  persistState(state);
  return { ...next };
}

export function addUpdateEntry(input: Omit<UpdateLogEntry, 'id' | 'createdAt'>): UpdateLogEntry {
  const state = loadState();
  const allowedCategories: UpdateLogEntry['category'][] = ['feature', 'security', 'performance', 'fix'];
  const entry: UpdateLogEntry = {
    id: `upd-${crypto.randomBytes(4).toString('hex')}`,
    version: input.version.trim().slice(0, 24) || '1.0.x',
    title: input.title.trim().slice(0, 120),
    notes: input.notes.trim().slice(0, 1200),
    category: allowedCategories.includes(input.category) ? input.category : 'feature',
    published: Boolean(input.published),
    createdAt: new Date().toISOString(),
  };
  state.updates.unshift(entry);
  persistState(state);
  return entry;
}

export function toggleUpdatePublished(id: string, published: boolean): UpdateLogEntry | null {
  const state = loadState();
  const found = state.updates.find((u) => u.id === id);
  if (!found) return null;
  found.published = Boolean(published);
  persistState(state);
  return { ...found };
}

export function deleteUpdateEntry(id: string): boolean {
  const state = loadState();
  const before = state.updates.length;
  state.updates = state.updates.filter((u) => u.id !== id);
  if (state.updates.length === before) return false;
  persistState(state);
  return true;
}
