import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  label?: string;
  iosGuideTitle?: string;
  iosStep1?: string;
  iosStep2?: string;
}

export function PWAInstallButton({
  label = 'Install App',
  iosGuideTitle = 'Install Nova Chat',
  iosStep1 = 'Tap the Share button in your browser toolbar.',
  iosStep2 = 'Select "Add to Home Screen".',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex w-full items-center gap-2.5 rounded-xl border border-[#8AB4F8]/25 bg-[#8AB4F8]/10 px-3 py-2 text-[13px] font-medium text-[#A6C7FA] transition-colors hover:bg-[#8AB4F8]/20 hover:text-white cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex w-full items-center gap-2.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-[13px] font-medium text-[#C4C9D0] transition-colors hover:bg-white/[0.09] hover:text-white cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-xs rounded-2xl border border-white/[0.12] bg-[#13161B] p-5 text-[#E8EAED] shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-white">{iosGuideTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#C4C9D0]">
                <li className="flex items-start gap-2">
                  <Share className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8AB4F8]" />
                  <span>{iosStep1}</span>
                </li>
                <li>{iosStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-white/[0.08] py-2 text-xs font-medium text-white hover:bg-white/[0.14] cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
