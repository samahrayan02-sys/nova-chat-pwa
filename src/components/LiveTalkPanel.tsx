import { AlertCircle, Loader2, Mic, MicOff, PhoneOff, RotateCcw, Volume2 } from 'lucide-react';
import type { TranslationStrings } from '../i18n/languages';
import { formatMmSs } from '../lib/storage';
import { NovaEmblem } from './NovaEmblem';

export type LiveTalkStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'muted' | 'error';

interface LiveTalkPanelProps {
  t: TranslationStrings;
  status: LiveTalkStatus;
  muted: boolean;
  transcript: string;
  lastReply: string;
  errorMessage: string | null;
  remainingTurns: number;
  maxTurns: number;
  remainingSeconds: number;
  resetCountdown: string;
  speechLang?: string;
  onChangeSpeechLang?: (lang: string) => void;
  onToggleMute: () => void;
  onStop: () => void;
  onListenAgain: () => void;
}

export function LiveTalkPanel({
  t,
  status,
  muted,
  transcript,
  lastReply,
  errorMessage,
  remainingTurns,
  maxTurns,
  remainingSeconds,
  resetCountdown,
  speechLang = 'auto',
  onChangeSpeechLang,
  onToggleMute,
  onStop,
  onListenAgain,
}: LiveTalkPanelProps) {
  const effectiveStatus: LiveTalkStatus = muted && status === 'listening' ? 'muted' : status;

  const statusLabel =
    effectiveStatus === 'listening'
      ? t.liveTalkListening
      : effectiveStatus === 'thinking'
        ? t.liveTalkThinking
        : effectiveStatus === 'speaking'
          ? t.liveTalkSpeaking
          : effectiveStatus === 'muted'
            ? t.micMuted
            : effectiveStatus === 'error'
              ? errorMessage || t.micError
              : t.liveTalkHint;

  const orbCoreClass =
    effectiveStatus === 'listening'
      ? 'from-[#8AB4F8] via-[#4F8CF6] to-[#1E3A8A] shadow-[0_0_80px_rgba(138,180,248,0.45)] scale-105'
      : effectiveStatus === 'thinking'
        ? 'from-[#A78BFA] via-[#6366F1] to-[#1E1B4B] shadow-[0_0_70px_rgba(129,140,248,0.4)] scale-100'
        : effectiveStatus === 'speaking'
          ? 'from-[#34D399] via-[#10B981] to-[#064E3B] shadow-[0_0_90px_rgba(52,211,153,0.45)] scale-110'
          : effectiveStatus === 'error'
            ? 'from-[#F87171] via-[#DC2626] to-[#450A0A] shadow-[0_0_60px_rgba(248,113,113,0.3)] scale-95'
            : 'from-[#374151] via-[#1F2937] to-[#111827] shadow-[0_0_30px_rgba(255,255,255,0.06)] scale-95';

  const ringColorClass =
    effectiveStatus === 'listening'
      ? 'border-[#8AB4F8]/40'
      : effectiveStatus === 'thinking'
        ? 'border-[#818CF8]/40'
        : effectiveStatus === 'speaking'
          ? 'border-emerald-400/45'
          : effectiveStatus === 'error'
            ? 'border-red-400/35'
            : 'border-white/[0.12]';

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col justify-between bg-[#07090D]/95 px-5 pt-6 pb-8 text-[#E8EAED] backdrop-blur-xl sm:px-8"
      role="dialog"
      aria-modal="true"
      aria-label={t.liveTalk}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <NovaEmblem size={28} />
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold text-white">
              {t.liveTalk}
            </div>
            <div className="truncate text-[11px] text-[#9AA0A6] tabular-nums">
              {remainingTurns}/{maxTurns} {t.voiceQuotaLeft} · {formatMmSs(remainingSeconds)}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onChangeSpeechLang && (
            <select
              value={speechLang}
              onChange={(e) => onChangeSpeechLang(e.target.value)}
              aria-label={t.languageLabel}
              className="rounded-lg border border-white/[0.12] bg-[#13161B] px-2.5 py-1 text-[11px] font-medium text-[#E8EAED] focus:outline-none cursor-pointer"
            >
              <option value="auto">Auto</option>
              <option value="ar-SA">العربية</option>
              <option value="en-US">English</option>
              <option value="fr-FR">Français</option>
            </select>
          )}
          <span className="shrink-0 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-[#C4C9D0] tabular-nums">
            {t.resetsIn} {resetCountdown}
          </span>
        </div>
      </div>

      {/* Center Animated Reactive Orb */}
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center py-6 text-center">
        <div className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
          {/* Outer reactive rings */}
          <div
            className={`absolute inset-0 rounded-full border transition-all duration-500 ${ringColorClass} ${
              effectiveStatus === 'listening' || effectiveStatus === 'speaking'
                ? 'animate-ping opacity-35'
                : effectiveStatus === 'thinking'
                  ? 'animate-pulse opacity-60'
                  : 'opacity-25'
            }`}
            style={{ animationDuration: effectiveStatus === 'speaking' ? '1.6s' : '2.4s' }}
          />
          <div
            className={`absolute inset-5 rounded-full border transition-all duration-500 ${ringColorClass} ${
              effectiveStatus === 'listening' || effectiveStatus === 'speaking'
                ? 'animate-pulse opacity-70'
                : 'opacity-30'
            }`}
          />

          {/* Main glowing orb */}
          <div
            className={`relative flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br transition-all duration-500 sm:h-36 sm:w-36 ${orbCoreClass}`}
          >
            {effectiveStatus === 'listening' ? (
              <Mic className="h-10 w-10 text-white" />
            ) : effectiveStatus === 'thinking' ? (
              <Loader2 className="h-10 w-10 animate-spin text-white" />
            ) : effectiveStatus === 'speaking' ? (
              <Volume2 className="h-10 w-10 animate-pulse text-white" />
            ) : effectiveStatus === 'muted' ? (
              <MicOff className="h-10 w-10 text-[#C4C9D0]" />
            ) : effectiveStatus === 'error' ? (
              <AlertCircle className="h-10 w-10 text-white" />
            ) : (
              <Mic className="h-10 w-10 text-[#C4C9D0]" />
            )}
          </div>
        </div>

        {/* Status label */}
        <div
          className={`mt-6 text-base font-semibold tracking-tight sm:text-lg ${
            effectiveStatus === 'error'
              ? 'text-red-300'
              : effectiveStatus === 'speaking'
                ? 'text-emerald-300'
                : effectiveStatus === 'listening'
                  ? 'text-[#8AB4F8]'
                  : 'text-white'
          }`}
          dir="auto"
        >
          {statusLabel}
        </div>

        {/* Concise Transcript & Latest Reply */}
        <div className="mt-5 w-full space-y-2.5 text-start">
          {transcript && (
            <div className="rounded-2xl border border-[#8AB4F8]/20 bg-[#131720]/90 px-4 py-2.5">
              <div className="text-[10.5px] font-medium uppercase tracking-wide text-[#8AB4F8]">
                {t.youSaid}
              </div>
              <p className="mt-0.5 line-clamp-3 text-sm leading-relaxed text-white" dir="auto">
                {transcript}
              </p>
            </div>
          )}

          {lastReply && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#13161B]/80 px-4 py-2.5">
              <div className="text-[10.5px] font-medium uppercase tracking-wide text-emerald-300">
                {t.assistantReply}
              </div>
              <p className="mt-0.5 line-clamp-3 text-[13.5px] leading-relaxed text-[#D2D6DC]" dir="auto">
                {lastReply}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mx-auto flex w-full max-w-md items-center justify-center gap-4">
        {/* Mute / Unmute Mic */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? t.unmuteMic : t.muteMic}
          className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border transition-colors cursor-pointer ${
            muted
              ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
              : 'border-white/[0.15] bg-white/[0.08] text-white hover:bg-white/[0.14]'
          }`}
          title={muted ? t.unmuteMic : t.muteMic}
        >
          {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        {/* Retry button shown on error */}
        {status === 'error' && (
          <button
            type="button"
            onClick={onListenAgain}
            aria-label={t.regenerate}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#8AB4F8]/40 bg-[#8AB4F8]/15 text-[#8AB4F8] transition-colors hover:bg-[#8AB4F8]/25 cursor-pointer"
            title={t.regenerate}
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        )}

        {/* End Call */}
        <button
          type="button"
          onClick={onStop}
          aria-label={t.endCall}
          className="inline-flex h-14 items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-semibold text-white shadow-lg shadow-red-900/40 transition-colors hover:bg-red-500 cursor-pointer"
        >
          <PhoneOff className="h-5 w-5" />
          <span>{t.endCall}</span>
        </button>
      </div>
    </div>
  );
}
