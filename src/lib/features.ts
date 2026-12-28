// Centralized feature flags & default daily quota limits for Nova Chat.
// Set VITE_ENABLE_IMAGE_GENERATION=true in your environment to enable image generation by default.

export const ENABLE_IMAGE_GENERATION_ENV =
  String(import.meta.env.VITE_ENABLE_IMAGE_GENERATION ?? 'false').toLowerCase() === 'true';

export const DEFAULT_DAILY_CHAT_LIMIT = Math.max(
  1,
  Number(import.meta.env.VITE_DAILY_MESSAGE_LIMIT ?? 20) || 20,
);

export const DEFAULT_DAILY_VOICE_TURNS = Math.max(
  1,
  Number(import.meta.env.VITE_DAILY_VOICE_LIMIT ?? 5) || 5,
);

export const DEFAULT_DAILY_VOICE_SECONDS = Math.max(
  30,
  Number(import.meta.env.VITE_DAILY_VOICE_SECONDS ?? 180) || 180,
);

export const DEFAULT_DAILY_MEDIA_LIMIT = Math.max(
  1,
  Number(import.meta.env.VITE_DAILY_MEDIA_LIMIT ?? 4) || 4,
);

export const DEFAULT_DAILY_IMAGE_LIMIT = 5;
export const COOLDOWN_SECONDS = 10;

export const PROJECT_DEVELOPER_LABEL = 'Rayan Samah | Zynex AI';
export const PROJECT_DEVELOPED_BY_LINE = 'Developed by Rayan Samah | Zynex AI';
export const INDEPENDENT_PROJECT_LABEL = 'Independent AI Project';

export function formatDevelopedByLine(rawDeveloperName?: string | null): string {
  const trimmed = (rawDeveloperName || '').trim();
  if (!trimmed || trimmed === 'Rayan Samah' || trimmed === PROJECT_DEVELOPER_LABEL) {
    return PROJECT_DEVELOPED_BY_LINE;
  }
  return trimmed.startsWith('Developed by ') ? trimmed : `Developed by ${trimmed}`;
}
