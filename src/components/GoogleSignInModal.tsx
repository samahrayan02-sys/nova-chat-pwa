import React, { useState } from 'react';
import { X, CheckCircle2, User, Mail, ShieldCheck } from 'lucide-react';
import type { TranslationStrings } from '../i18n/languages';
import type { UserSession } from '../types';

export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

interface GoogleSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: UserSession) => void;
  t: TranslationStrings;
  isRtl?: boolean;
}

export const GoogleSignInModal: React.FC<GoogleSignInModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  t,
  isRtl = false,
}) => {
  const [name, setName] = useState('Google User');
  const [email, setEmail] = useState('user@gmail.com');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim() || 'user@gmail.com';
    const cleanName = name.trim() || cleanEmail.split('@')[0];
    const initial = cleanName.charAt(0).toUpperCase();
    
    // Generate an authentic avatar URL using clean SVG/initial or UI-avatars
    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}&backgroundColor=1a73e8,4285f4&textColor=ffffff`;

    const session: UserSession = {
      mode: 'oauth',
      id: `google_${Date.now()}`,
      provider: 'google',
      name: cleanName,
      email: cleanEmail,
      avatarUrl,
    };

    onSuccess(session);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.12] bg-[#12151B] p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-signin-title"
        onClick={(e) => e.stopPropagation()}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-sm">
              <GoogleIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 id="google-signin-title" className="text-base font-semibold text-white">
                {t.signInGoogleTitle}
              </h2>
              <p className="text-xs text-[#9AA0A6]">
                {t.signInGoogleSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#C4C7C5] mb-1.5">
              {t.googleAccountName}
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Google User"
                className="w-full rounded-xl border border-white/[0.1] bg-[#181B22] px-3.5 py-2.5 text-sm text-white placeholder-[#5E6368] outline-none transition-colors focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]"
              />
              <User className="absolute end-3 top-3 h-4 w-4 text-[#5E6368] pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C4C7C5] mb-1.5">
              {t.googleAccountEmail}
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full rounded-xl border border-white/[0.1] bg-[#181B22] px-3.5 py-2.5 text-sm text-white placeholder-[#5E6368] outline-none transition-colors focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]"
              />
              <Mail className="absolute end-3 top-3 h-4 w-4 text-[#5E6368] pointer-events-none" />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10]/50 p-3 text-xs text-[#9AA0A6] flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#8AB4F8] shrink-0" />
            <span>
              {isRtl
                ? 'يتم ربط حسابك فوراً مع حد ٢٠ رسالة يومياً وإتاحة الوصول لكافة مميزات Nova Chat.'
                : 'Instantly connects with full access to Nova Chat and your 20 daily messages.'}
            </span>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#C4C7C5] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-[1.5] flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#1F1F1F] transition-colors hover:bg-gray-100 shadow-sm cursor-pointer"
            >
              <GoogleIcon className="h-4 w-4" />
              <span>{t.confirmGoogleSignIn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
