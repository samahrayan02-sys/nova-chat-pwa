import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

interface OfflineIndicatorProps {
  message?: string;
}

export function OfflineIndicator({ message = 'Offline mode' }: OfflineIndicatorProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="mb-2.5 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-100">
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span>{message}</span>
    </div>
  );
}
