import { useState } from 'react';
import { Fingerprint, ShieldCheck } from 'lucide-react';
import { verifyBiometricLock } from '../lib/biometrics';
import type { TranslationStrings } from '../i18n/languages';
import { NovaEmblem } from './NovaEmblem';

interface BiometricGateProps {
  t: TranslationStrings;
  onUnlocked: () => void;
}

export function BiometricGate({ t, onUnlocked }: BiometricGateProps) {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleUnlock = async () => {
    setChecking(true);
    setMessage(null);
    const res = await verifyBiometricLock();
    setChecking(false);
    if (res.ok) {
      onUnlocked();
    } else {
      setMessage(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0D10] px-6 text-center">
      <NovaEmblem size={56} className="mb-6" />
      <h1 className="font-display text-2xl font-semibold text-white">Nova Chat Locked</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#9AA0A6]">
        {t.biometricDesc}
      </p>

      <div className="mt-8 flex flex-col items-center gap-3 w-full max-w-xs">
        <button
          type="button"
          onClick={() => void handleUnlock()}
          disabled={checking}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8AB4F8] px-5 py-3 text-sm font-semibold text-[#0B0D10] transition-colors hover:bg-[#A6C7FA] disabled:opacity-50 cursor-pointer"
        >
          <Fingerprint className="h-4 w-4" />
          <span>{checking ? 'Verifying...' : t.unlockApp}</span>
        </button>

        <button
          type="button"
          onClick={onUnlocked}
          className="text-xs font-medium text-[#9AA0A6] underline underline-offset-4 transition-colors hover:text-white cursor-pointer"
        >
          {t.skipUnlock}
        </button>
      </div>

      {message && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 max-w-sm">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
