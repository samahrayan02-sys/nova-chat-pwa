import { GoogleGenAI } from '@google/genai';

const ALLOWED_TEXT_MODELS = new Set([
  'gemini-helium',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.5-flash-lite',
]);

const ALLOWED_ASPECT_RATIOS = new Set([
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
]);

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

export function getGeminiClient(overrideKey?: string): GoogleGenAI | null {
  const customKey = (overrideKey || '').trim();
  if (customKey) {
    return new GoogleGenAI({
      apiKey: customKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  const apiKey = process.env['GEMINI_API_KEY']?.trim() || '';
  if (!apiKey) return null;
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export function resolveSafeTextModel(requested?: string): string {
  const trimmed = (requested || '').trim();
  if (ALLOWED_TEXT_MODELS.has(trimmed)) return trimmed;
  return 'gemini-3.5-flash-lite';
}

export function resolveSafeAspectRatio(requested?: string): string {
  const trimmed = (requested || '').trim();
  if (ALLOWED_ASPECT_RATIOS.has(trimmed)) return trimmed;
  return '1:1';
}

export function buildNovaSystemInstruction(
  developerName = 'Rayan Samah',
  overridePrompt = '',
): string {
  const base = [
    'You are Nova Chat, a modern, fast, helpful, and thoughtful AI assistant.',
    `IDENTITY RULE (STRICT): You were created and developed by ${developerName}. Whenever any user asks who made you, who created you, who developed you, or about your creator/developer in ANY language, clearly state that you were developed by ${developerName}.`,
    'LANGUAGE RULE (STRICT): Regardless of the app interface language, ALWAYS reply automatically in the EXACT same language the user used in their latest message. If they write in Arabic, reply in natural fluent Arabic. If they write in English, reply in English. If they write in French, Japanese, Spanish, Turkish, etc., reply in that language.',
    'FORMATTING: Use clean Markdown formatting (headings, bullet lists, bold emphasis, and fenced code blocks with language tags) where helpful. Be clear, direct, and well-structured.',
  ];
  if (overridePrompt.trim()) {
    base.push(`ADDITIONAL SYSTEM NOTES:\n${overridePrompt.trim()}`);
  }
  return base.join('\n\n');
}

export function classifyGeminiError(err: unknown): {
  status: number;
  code: 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'MODEL_ERROR';
  message: string;
} {
  const errObj = err as { name?: string; status?: number; message?: string } | null;
  const errStatus = typeof errObj?.status === 'number' ? errObj.status : 0;
  const errName = (errObj?.name || '').toLowerCase();
  const raw = err instanceof Error ? err.message : String(err || 'Unknown Gemini API error');
  const lower = raw.toLowerCase();

  if (
    errStatus === 401 ||
    errStatus === 403 ||
    errName.includes('authentication') ||
    errName.includes('permission') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('401')
  ) {
    return {
      status: errStatus === 401 ? 401 : 403,
      code: 'INVALID_KEY',
      message:
        'The attached Gemini API key was rejected (401/403). Please check or update GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (
    errStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('429')
  ) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message:
        'Gemini API quota reached. If using a paid-only model such as image generation, select a billing-enabled key in Settings > Secrets.',
    };
  }

  if (lower.includes('fetch failed') || lower.includes('network') || lower.includes('econnreset')) {
    return {
      status: 503,
      code: 'NETWORK',
      message: 'Unable to reach the Gemini API service right now. Please try again.',
    };
  }

  return {
    status: 500,
    code: 'MODEL_ERROR',
    message: raw.slice(0, 260) || 'Gemini request failed.',
  };
}
