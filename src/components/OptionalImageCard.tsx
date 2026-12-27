import { useRef, useState } from 'react';
import { AlertCircle, Download, Loader2, RotateCcw } from 'lucide-react';
import type { TranslationStrings } from '../i18n/languages';
import { buildPollinationsImageUrl } from '../lib/storage';

interface OptionalImageCardProps {
  t: TranslationStrings;
  prompt: string;
  initialUrl: string;
  counted: boolean;
  onLoadedOnce: (finalUrl: string) => void;
  onLoadFailed: () => void;
}

export function OptionalImageCard({
  t,
  prompt,
  initialUrl,
  counted,
  onLoadedOnce,
  onLoadFailed,
}: OptionalImageCardProps) {
  const [src, setSrc] = useState(initialUrl);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(counted ? 'loaded' : 'loading');
  const didNotifyRef = useRef(counted);

  const handleLoad = () => {
    setStatus('loaded');
    if (!didNotifyRef.current) {
      didNotifyRef.current = true;
      onLoadedOnce(src);
    }
  };

  const handleError = () => {
    setStatus('error');
    onLoadFailed();
  };

  const handleRetry = () => {
    setStatus('loading');
    const refreshed = `${buildPollinationsImageUrl(prompt)}&seed=${Date.now() % 100000}`;
    setSrc(refreshed);
  };

  const handleDownload = async () => {
    try {
      const resp = await fetch(src);
      if (!resp.ok) throw new Error('download failed');
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = `nova-chat-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch {
      const a = document.createElement('a');
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#13161B]">
      {status === 'loading' && (
        <div className="flex h-64 w-full flex-col items-center justify-center gap-2.5 text-xs text-[#9AA0A6]">
          <Loader2 className="h-6 w-6 animate-spin text-[#8AB4F8]" />
          <span>{t.imageLoading}</span>
        </div>
      )}

      {status === 'error' && (
        <div className="flex h-48 w-full flex-col items-center justify-center gap-3 px-4 text-center text-xs text-red-200">
          <AlertCircle className="h-6 w-6 text-red-400" />
          <p className="max-w-xs leading-relaxed">{t.imageLoadError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.15] bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.12] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.regenerate}</span>
          </button>
        </div>
      )}

      <img
        src={src}
        alt={prompt}
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full max-w-md object-cover transition-opacity duration-300 ${
          status === 'loaded' ? 'block opacity-100' : 'hidden opacity-0'
        }`}
      />

      {status === 'loaded' && (
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-3.5 py-2.5 text-xs">
          <span className="truncate text-[#9AA0A6]" dir="auto">
            {prompt}
          </span>
          <button
            type="button"
            onClick={() => void handleDownload()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 py-1 font-medium text-white hover:bg-white/[0.14] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.downloadImage}</span>
          </button>
        </div>
      )}
    </div>
  );
}
