import type {
  ChatSession,
  ComposerDraft,
  DailyQuotaState,
  GeneratedImageItem,
  LocalMetrics,
  ProviderId,
  QueuedMessage,
  UserSession,
  VoiceQuotaState,
} from '../types';
import {
  idbDeleteDraft,
  idbLoadAllDrafts,
  idbLoadQueue,
  idbLoadSessions,
  idbSaveDraft,
  idbSaveQueue,
  idbSaveSessions,
  idbSetKV,
} from './indexedDb';

const CHATS_KEY = 'nova_chat_sessions_v1';
const DRAFTS_KEY = 'nova_chat_drafts_v1';
const QUEUE_KEY = 'nova_chat_offline_queue_v1';
const IMAGES_KEY = 'nova_chat_images_v1';
const QUOTA_KEY = 'nova_chat_daily_quota_v1';
const METRICS_KEY = 'nova_chat_local_metrics_v1';
const PREFS_KEY = 'nova_chat_prefs_v3';
const LEGACY_PREFS_V2_KEY = 'nova_chat_prefs_v2';
const LEGACY_PREFS_KEY = 'nova_chat_prefs_v1';
const WELCOME_SEEN_KEY = 'nova_chat_welcome_seen_v1';
const USER_SESSION_KEY = 'nova_chat_user_session_v1';

export interface LocalPrefs {
  language: string;
  provider: ProviderId;
  model: string;
  customBaseUrl: string;
  lastTestedAt: number | null;
  lastTestOk: boolean | null;
}

const DEFAULT_PREFS: LocalPrefs = {
  language: 'en',
  provider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  customBaseUrl: '',
  lastTestedAt: null,
  lastTestOk: null,
};

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, midnight.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatMmSs(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function loadPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      const legacyV2 = localStorage.getItem(LEGACY_PREFS_V2_KEY);
      const legacyV1 = localStorage.getItem(LEGACY_PREFS_KEY);
      const legacyRaw = legacyV2 || legacyV1;
      if (legacyRaw) {
        try {
          const legacy = JSON.parse(legacyRaw) as Partial<LocalPrefs>;
          const migrated: LocalPrefs = {
            ...DEFAULT_PREFS,
            provider: legacy.provider || DEFAULT_PREFS.provider,
            model: legacy.model || DEFAULT_PREFS.model,
            customBaseUrl: legacy.customBaseUrl || '',
            lastTestedAt: legacy.lastTestedAt ?? null,
            lastTestOk: legacy.lastTestOk ?? null,
            language: legacyV2 ? legacy.language || 'en' : 'en',
          };
          if (
            migrated.provider === 'gemini' &&
            (migrated.model === 'gemini-helium' ||
              migrated.model === 'gemini-2.5-flash' ||
              migrated.model === 'gemini-2.0-flash' ||
              migrated.model === 'gemini-2.5-flash-lite')
          ) {
            migrated.model = 'gemini-3.5-flash-lite';
          }
          localStorage.setItem(PREFS_KEY, JSON.stringify(migrated));
          return migrated;
        } catch {
          return { ...DEFAULT_PREFS };
        }
      }
      return { ...DEFAULT_PREFS };
    }
    const merged = { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<LocalPrefs>) };
    if (
      merged.provider === 'gemini' &&
      (merged.model === 'gemini-2.5-flash' ||
        merged.model === 'gemini-2.0-flash' ||
        merged.model === 'gemini-2.5-flash-lite')
    ) {
      merged.model = 'gemini-3.5-flash-lite';
    }
    return merged;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: LocalPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
  void idbSetKV('prefs', prefs);
}

export function loadChatSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(sessions.slice(0, 100)));
  } catch {
    // Handle storage quota softly; IndexedDB holds full capacity
  }
  void idbSaveSessions(sessions);
}

export async function hydrateSessionsFromIDB(): Promise<ChatSession[] | null> {
  return idbLoadSessions();
}

export function loadDraftsMap(): Record<string, ComposerDraft> {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ComposerDraft>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDraftEntry(draft: ComposerDraft): Record<string, ComposerDraft> {
  const map = loadDraftsMap();
  if (!draft.text.trim() && !draft.attachment) {
    delete map[draft.key];
    void idbDeleteDraft(draft.key);
  } else {
    map[draft.key] = draft;
    void idbSaveDraft(draft);
  }
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota if attachment is large; IndexedDB still saves it
  }
  return map;
}

export async function hydrateDraftsFromIDB(): Promise<Record<string, ComposerDraft> | null> {
  return idbLoadAllDrafts();
}

export function loadQueuedMessages(): QueuedMessage[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQueuedMessages(items: QueuedMessage[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
  void idbSaveQueue(items);
}

export async function hydrateQueueFromIDB(): Promise<QueuedMessage[] | null> {
  return idbLoadQueue();
}

export function loadGeneratedImages(): GeneratedImageItem[] {
  try {
    const raw = localStorage.getItem(IMAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GeneratedImageItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGeneratedImages(images: GeneratedImageItem[]): void {
  try {
    // Cap locally saved base64 images to avoid blowing localStorage quota
    localStorage.setItem(IMAGES_KEY, JSON.stringify(images.slice(0, 12)));
  } catch {
    // Keep newest 4 if storage is tight
    try {
      localStorage.setItem(IMAGES_KEY, JSON.stringify(images.slice(0, 4)));
    } catch {
      // Ignore if full
    }
  }
}

export function loadDailyQuota(): DailyQuotaState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(QUOTA_KEY);
    if (!raw) return { dateKey: today, used: 0 };
    const parsed = JSON.parse(raw) as DailyQuotaState;
    if (parsed.dateKey !== today) return { dateKey: today, used: 0 };
    return { dateKey: today, used: Math.max(0, Number(parsed.used) || 0) };
  } catch {
    return { dateKey: today, used: 0 };
  }
}

export function incrementDailyQuota(): DailyQuotaState {
  const current = loadDailyQuota();
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: current.used + 1 };
  localStorage.setItem(QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function refundDailyQuota(): DailyQuotaState {
  const current = loadDailyQuota();
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: Math.max(0, current.used - 1) };
  localStorage.setItem(QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function resetDailyQuota(): DailyQuotaState {
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: 0 };
  localStorage.setItem(QUOTA_KEY, JSON.stringify(next));
  return next;
}

const FREE_IMAGE_QUOTA_KEY = 'nova_chat_free_image_quota_v1';
export const FREE_IMAGE_DAILY_LIMIT = 5;

export function buildPollinationsImageUrl(prompt: string): string {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.trim())}?width=1024&height=1024&nologo=true`;
}

export function loadFreeImageQuota(): DailyQuotaState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(FREE_IMAGE_QUOTA_KEY);
    if (!raw) return { dateKey: today, used: 0 };
    const parsed = JSON.parse(raw) as DailyQuotaState;
    if (parsed.dateKey !== today) return { dateKey: today, used: 0 };
    return { dateKey: today, used: Math.max(0, Number(parsed.used) || 0) };
  } catch {
    return { dateKey: today, used: 0 };
  }
}

export function incrementFreeImageQuota(): DailyQuotaState {
  const current = loadFreeImageQuota();
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: current.used + 1 };
  localStorage.setItem(FREE_IMAGE_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function resetFreeImageQuota(): DailyQuotaState {
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: 0 };
  localStorage.setItem(FREE_IMAGE_QUOTA_KEY, JSON.stringify(next));
  return next;
}

const VOICE_QUOTA_KEY = 'nova_chat_voice_quota_v1';

export function loadVoiceQuota(): VoiceQuotaState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(VOICE_QUOTA_KEY);
    if (!raw) return { dateKey: today, turnsUsed: 0, secondsUsed: 0 };
    const parsed = JSON.parse(raw) as Partial<VoiceQuotaState>;
    if (parsed.dateKey !== today) return { dateKey: today, turnsUsed: 0, secondsUsed: 0 };
    return {
      dateKey: today,
      turnsUsed: Math.max(0, Number(parsed.turnsUsed) || 0),
      secondsUsed: Math.max(0, Number(parsed.secondsUsed) || 0),
    };
  } catch {
    return { dateKey: today, turnsUsed: 0, secondsUsed: 0 };
  }
}

export function incrementVoiceTurns(): VoiceQuotaState {
  const current = loadVoiceQuota();
  const next: VoiceQuotaState = {
    dateKey: getTodayDateKey(),
    turnsUsed: current.turnsUsed + 1,
    secondsUsed: current.secondsUsed,
  };
  localStorage.setItem(VOICE_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function addVoiceSeconds(deltaSeconds: number): VoiceQuotaState {
  const current = loadVoiceQuota();
  const next: VoiceQuotaState = {
    dateKey: getTodayDateKey(),
    turnsUsed: current.turnsUsed,
    secondsUsed: Math.max(0, current.secondsUsed + Math.max(0, deltaSeconds)),
  };
  localStorage.setItem(VOICE_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function resetVoiceQuota(): VoiceQuotaState {
  const next: VoiceQuotaState = { dateKey: getTodayDateKey(), turnsUsed: 0, secondsUsed: 0 };
  localStorage.setItem(VOICE_QUOTA_KEY, JSON.stringify(next));
  return next;
}

const MEDIA_QUOTA_KEY = 'nova_chat_media_quota_v1';

export function loadMediaQuota(): DailyQuotaState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(MEDIA_QUOTA_KEY);
    if (!raw) return { dateKey: today, used: 0 };
    const parsed = JSON.parse(raw) as Partial<DailyQuotaState>;
    if (parsed.dateKey !== today) return { dateKey: today, used: 0 };
    return { dateKey: today, used: Math.max(0, Number(parsed.used) || 0) };
  } catch {
    return { dateKey: today, used: 0 };
  }
}

export function incrementMediaQuota(): DailyQuotaState {
  const current = loadMediaQuota();
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: current.used + 1 };
  localStorage.setItem(MEDIA_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function refundMediaQuota(): DailyQuotaState {
  const current = loadMediaQuota();
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: Math.max(0, current.used - 1) };
  localStorage.setItem(MEDIA_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function resetMediaQuota(): DailyQuotaState {
  const next: DailyQuotaState = { dateKey: getTodayDateKey(), used: 0 };
  localStorage.setItem(MEDIA_QUOTA_KEY, JSON.stringify(next));
  return next;
}

export function loadLocalMetrics(): LocalMetrics {
  const empty: LocalMetrics = {
    totalMessagesSent: 0,
    totalImagesGenerated: 0,
    totalErrors: 0,
    totalLatencyMs: 0,
    latencySamples: 0,
    providerCounts: {},
    errorCounts: {},
    lastActiveAt: null,
  };
  try {
    const raw = localStorage.getItem(METRICS_KEY);
    if (!raw) return empty;
    return { ...empty, ...(JSON.parse(raw) as Partial<LocalMetrics>) };
  } catch {
    return empty;
  }
}

export function recordMessageMetric(provider: ProviderId, latencyMs?: number): void {
  const m = loadLocalMetrics();
  m.totalMessagesSent += 1;
  m.providerCounts[provider] = (m.providerCounts[provider] || 0) + 1;
  if (typeof latencyMs === 'number' && latencyMs > 0) {
    m.totalLatencyMs += latencyMs;
    m.latencySamples += 1;
  }
  m.lastActiveAt = Date.now();
  localStorage.setItem(METRICS_KEY, JSON.stringify(m));
}

export function recordImageMetric(provider: ProviderId): void {
  const m = loadLocalMetrics();
  m.totalImagesGenerated += 1;
  m.providerCounts[provider] = (m.providerCounts[provider] || 0) + 1;
  m.lastActiveAt = Date.now();
  localStorage.setItem(METRICS_KEY, JSON.stringify(m));
}

export function recordErrorMetric(code: string): void {
  const m = loadLocalMetrics();
  m.totalErrors += 1;
  m.errorCounts[code] = (m.errorCounts[code] || 0) + 1;
  m.lastActiveAt = Date.now();
  localStorage.setItem(METRICS_KEY, JSON.stringify(m));
}

export function resetLocalMetrics(): void {
  localStorage.removeItem(METRICS_KEY);
}

const LAST_SENT_KEY = 'nova_chat_last_sent_at';

export function loadLastMessageSentAt(): number {
  try {
    return Number(localStorage.getItem(LAST_SENT_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveLastMessageSentAt(ts: number): void {
  localStorage.setItem(LAST_SENT_KEY, String(ts));
}

export function getLocalStorageUsageBytes(): { totalBytes: number; breakdown: { key: string; bytes: number }[] } {
  const breakdown: { key: string; bytes: number }[] = [];
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) || '';
      const bytes = (key.length + val.length) * 2; // UTF-16 approximate bytes
      totalBytes += bytes;
      breakdown.push({ key, bytes });
    }
  } catch {
    // Ignore storage access errors
  }
  breakdown.sort((a, b) => b.bytes - a.bytes);
  return { totalBytes, breakdown };
}

export function exportFullAppBackup(): string {
  const dump: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith('nova_chat_')) continue;
    // Never export raw encrypted key material carelessly — skip encrypted api key vault
    if (key === 'nova_chat_encrypted_api_key') continue;
    const val = localStorage.getItem(key);
    if (val !== null) dump[key] = val;
  }
  return JSON.stringify(
    {
      app: 'Nova Chat',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      data: dump,
    },
    null,
    2,
  );
}

export function importFullAppBackup(jsonText: string): { ok: boolean; keysImported: number; error?: string } {
  try {
    const parsed = JSON.parse(jsonText) as { app?: string; data?: Record<string, unknown> };
    if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
      return { ok: false, keysImported: 0, error: 'Invalid backup JSON format.' };
    }
    let count = 0;
    for (const [key, val] of Object.entries(parsed.data)) {
      if (!key.startsWith('nova_chat_') || key === 'nova_chat_encrypted_api_key') continue;
      if (typeof val === 'string') {
        localStorage.setItem(key, val);
        count += 1;
      }
    }
    return { ok: true, keysImported: count };
  } catch {
    return { ok: false, keysImported: 0, error: 'Could not parse JSON backup file.' };
  }
}

export function clearNonEssentialCache(): void {
  localStorage.removeItem(LAST_SENT_KEY);
  localStorage.removeItem(METRICS_KEY);
}

export function isWelcomeSeen(): boolean {
  try {
    return localStorage.getItem(WELCOME_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setWelcomeSeen(seen = true): void {
  try {
    if (seen) {
      localStorage.setItem(WELCOME_SEEN_KEY, 'true');
    } else {
      localStorage.removeItem(WELCOME_SEEN_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredUserSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function saveStoredUserSession(session: UserSession | null): void {
  try {
    if (session) {
      localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(USER_SESSION_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}


