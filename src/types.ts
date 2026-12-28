export type ProviderId =
  | 'gemini'
  | 'openai'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'mistral'
  | 'anthropic'
  | 'custom';

export interface ProviderPreset {
  id: ProviderId;
  name: string;
  keyPlaceholder: string;
  baseUrl: string;
  defaultModel: string;
  models: { id: string; label: string }[];
  supportsImageGen: boolean;
  imageModel?: string;
  docsUrl: string;
  notes: string;
}

export interface ChatAttachment {
  id: string;
  kind: 'image' | 'camera' | 'file';
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string;
  textPreview?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  model?: string;
  provider?: ProviderId;
  error?: {
    code: 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'DAILY_LIMIT' | 'NO_KEY' | 'MODEL_ERROR' | 'MAINTENANCE';
    message: string;
  };
  latencyMs?: number;
  positiveContent?: string;
  viewMode?: 'original' | 'positive';
  imageUrl?: string;
  imagePrompt?: string;
  imageStatus?: 'loading' | 'loaded' | 'error';
  imageCounted?: boolean;
  attachment?: ChatAttachment;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface GeneratedImageItem {
  id: string;
  prompt: string;
  style: string;
  aspectRatio: string;
  dataUrl: string;
  provider: ProviderId;
  model: string;
  createdAt: number;
}

export interface DailyQuotaState {
  dateKey: string; // YYYY-MM-DD
  used: number;
}

export interface VoiceQuotaState {
  dateKey: string; // YYYY-MM-DD
  turnsUsed: number;
  secondsUsed: number;
}

export interface LocalMetrics {
  totalMessagesSent: number;
  totalImagesGenerated: number;
  totalErrors: number;
  totalLatencyMs: number;
  latencySamples: number;
  providerCounts: Record<string, number>;
  errorCounts: Record<string, number>;
  lastActiveAt: number | null;
}

export interface UserSession {
  mode: 'guest' | 'oauth';
  id: string;
  name: string;
  login?: string;
  email?: string;
  avatarUrl?: string;
  provider: 'guest' | 'github' | 'google';
}

export interface PublicSystemConfig {
  dailyMessageLimit: number;
  dailyVoiceLimit: number;
  dailyVoiceSecondsLimit: number;
  dailyMediaLimit: number;
  enableImageGeneration: boolean;
  welcomeHeadline: string;
  welcomeSubtitle: string;
  developerName: string;
  maintenanceMode: boolean;
  defaultProvider: ProviderId;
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

export interface ApiKeySettings {
  provider: ProviderId;
  model: string;
  customBaseUrl: string;
  keyMask: string | null;
  hasKey: boolean;
  lastTestedAt: number | null;
  lastTestOk: boolean | null;
}

export interface QueuedMessage {
  id: string;
  chatId: string;
  text: string;
  attachment?: ChatAttachment;
  createdAt: number;
  status: 'queued' | 'sending' | 'failed';
  errorMessage?: string;
}

export interface ComposerDraft {
  key: string; // chatId or '__new__'
  text: string;
  attachment?: ChatAttachment | null;
  updatedAt: number;
}

export type ActiveView = 'chat';
export type SettingsTab = 'general' | 'api' | 'security' | 'account' | 'updates' | 'about';
