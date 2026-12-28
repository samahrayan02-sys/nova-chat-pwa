import { useEffect, useState } from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    let reconnectTimer: number | null = null;

    const onOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(() => setJustReconnected(false), 3200);
    };

    const onOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, []);

  return { isOnline, justReconnected };
}

interface ConnectionBadgeProps {
  isOnline: boolean;
  justReconnected: boolean;
  onlineLabel: string;
  offlineLabel: string;
  reconnectedLabel: string;
}

export function ConnectionBadge({
  isOnline,
  justReconnected,
  onlineLabel,
  offlineLabel,
  reconnectedLabel,
}: ConnectionBadgeProps) {
  if (!isOnline) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-200 whitespace-nowrap"
        role="status"
      >
        <WifiOff className="h-3 w-3 text-amber-300" />
        <span>{offlineLabel}</span>
      </span>
    );
  }

  if (justReconnected) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-200 whitespace-nowrap"
        role="status"
      >
        <RefreshCw className="h-3 w-3 text-emerald-300" />
        <span>{reconnectedLabel}</span>
      </span>
    );
  }

  return (
    <span
      className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[11px] text-[#9AA0A6] whitespace-nowrap"
      title={onlineLabel}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      <span>{onlineLabel}</span>
    </span>
  );
}

interface OfflineIndicatorProps {
  isOnline: boolean;
  justReconnected: boolean;
  message?: string;
  reconnectedMessage?: string;
  queuedCount?: number;
  queuedLabel?: string;
  onFlushQueue?: () => void;
  sendNowLabel?: string;
}

export function OfflineIndicator({
  isOnline,
  justReconnected,
  message = 'Offline mode',
  reconnectedMessage = 'Back online',
  queuedCount = 0,
  queuedLabel = 'queued',
  onFlushQueue,
  sendNowLabel = 'Send now',
}: OfflineIndicatorProps) {
  if (isOnline && !justReconnected && queuedCount === 0) return null;

  if (!isOnline) {
    return (
      <div
        className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3.5 py-2.5 text-xs font-medium text-amber-100"
        role="status"
      >
        <div className="flex items-center gap-2 min-w-0">
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="leading-relaxed">{message}</span>
        </div>
        {queuedCount > 0 && (
          <span className="shrink-0 rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 tabular-nums">
            {queuedCount} {queuedLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-xs font-medium text-emerald-100"
      role="status"
    >
      <div className="flex items-center gap-2">
        <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
        <span>
          {justReconnected ? reconnectedMessage : `${queuedCount} ${queuedLabel}`}
        </span>
      </div>
      {queuedCount > 0 && onFlushQueue && (
        <button
          type="button"
          onClick={onFlushQueue}
          className="rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-semibold text-[#0B0D10] hover:bg-emerald-300 cursor-pointer"
        >
          {sendNowLabel}
        </button>
      )}
    </div>
  );
}
