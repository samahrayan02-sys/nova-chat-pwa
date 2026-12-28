// Safe Web Speech API (TTS & STT) helpers compatible with browsers and mobile WebViews

export interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function isTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSttSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function detectSpeechLang(text: string, fallbackLang = 'en-US'): string {
  if (/[\u0600-\u06FF]/.test(text)) return 'ar-SA';
  if (/[\u0590-\u05FF]/.test(text)) return 'he-IL';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru-RU';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja-JP';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko-KR';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';

  const map: Record<string, string> = {
    en: 'en-US',
    ar: 'ar-SA',
    fr: 'fr-FR',
    es: 'es-ES',
    de: 'de-DE',
    tr: 'tr-TR',
    ru: 'ru-RU',
    pt: 'pt-BR',
    it: 'it-IT',
    ja: 'ja-JP',
    ko: 'ko-KR',
    hi: 'hi-IN',
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
  };
  return map[fallbackLang] || fallbackLang || 'en-US';
}

export function stripMarkdownForSpeech(raw: string, lang?: string): string {
  const isArabic = /^ar/i.test(lang || '') || /[\u0600-\u06FF]/.test(raw);
  const codeWord = isArabic ? ' كود برمجي ' : ' code block ';
  return raw
    .replace(/```[\s\S]*?```/g, codeWord)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+>]{1,3}\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore WebView cancel quirks
  }
}

function pickBestVoice(targetLang: string): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const lowerTarget = targetLang.toLowerCase();
    const langPrefix = lowerTarget.split('-')[0];

    const score = (v: SpeechSynthesisVoice): number => {
      const vLang = v.lang.toLowerCase();
      const name = v.name.toLowerCase();
      let pts = 0;
      if (vLang === lowerTarget) pts += 100;
      else if (vLang.startsWith(langPrefix)) pts += 60;
      else return -1;
      if (name.includes('natural') || name.includes('neural') || name.includes('enhanced')) pts += 25;
      if (name.includes('google') || name.includes('microsoft')) pts += 12;
      if (v.localService) pts += 8;
      if (v.default) pts += 4;
      return pts;
    };

    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -1;
    for (const v of voices) {
      const s = score(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return best;
  } catch {
    return null;
  }
}

export function speakText(
  text: string,
  opts: {
    lang?: string;
    rate?: number;
    onEnd?: () => void;
    onError?: () => void;
  } = {},
): boolean {
  if (!isTtsSupported()) return false;
  const clean = stripMarkdownForSpeech(text, opts.lang);
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const targetLang = detectSpeechLang(clean, opts.lang || 'en');
    utterance.lang = targetLang;
    utterance.rate = opts.rate ?? 1;
    utterance.pitch = 1;

    const matched = pickBestVoice(targetLang);
    if (matched) utterance.voice = matched;

    let settled = false;
    const finish = (cb?: () => void) => {
      if (settled) return;
      settled = true;
      cb?.();
    };

    utterance.onend = () => finish(opts.onEnd);
    utterance.onerror = () => finish(opts.onError);

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    opts.onError?.();
    return false;
  }
}
