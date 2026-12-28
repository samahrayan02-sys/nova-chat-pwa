import React, { useState } from 'react';
import { Sparkles, ArrowRight, ArrowLeft, Globe, ShieldCheck } from 'lucide-react';
import { NovaEmblem } from './NovaEmblem';
import { GoogleIcon, GoogleSignInModal } from './GoogleSignInModal';
import { LegalModal } from './LegalModals';
import type { TranslationStrings } from '../i18n/languages';
import type { UserSession } from '../types';

interface WelcomeScreenProps {
  onContinueAsGuest: () => void;
  onGoogleSignInSuccess: (session: UserSession) => void;
  t: TranslationStrings;
  isRtl?: boolean;
  currentLanguage: string;
  onChangeLanguage: (code: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onContinueAsGuest,
  onGoogleSignInSuccess,
  t,
  isRtl = false,
  currentLanguage,
  onChangeLanguage,
}) => {
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#0B0D10] px-4 py-8 sm:py-12 text-[#E8EAED] select-none"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Background ambient lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/4 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] sm:h-[480px] sm:w-[480px] rounded-full bg-[#8AB4F8]/[0.07] blur-[110px]" />
        <div className="absolute right-10 bottom-10 h-[220px] w-[220px] rounded-full bg-[#A8C7FA]/[0.04] blur-[90px]" />
      </div>

      {/* Top Bar: Quick language toggle */}
      <div className="relative z-10 mx-auto flex w-full max-w-sm sm:max-w-md justify-end">
        <button
          type="button"
          onClick={() => onChangeLanguage(currentLanguage === 'ar' ? 'en' : 'ar')}
          className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs text-[#9AA0A6] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          aria-label="Toggle language"
        >
          <Globe className="h-3.5 w-3.5" />
          <span className="font-medium">{currentLanguage === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Centered Main Content Card */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-sm sm:max-w-md flex-col items-center text-center">
        {/* 1. Nova Chat App Logo & Name */}
        <div className="relative mb-5 flex items-center justify-center">
          <div className="absolute -inset-2 rounded-2xl bg-gradient-to-tr from-[#8AB4F8]/20 to-[#D2E3FC]/10 blur-md" />
          <div className="relative rounded-2xl p-1 border border-white/[0.12] bg-[#12151B] shadow-2xl">
            <NovaEmblem size={68} className="rounded-xl shadow-inner" />
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
          Nova Chat
        </h1>

        <p className="text-sm sm:text-base text-[#9AA0A6] max-w-xs sm:max-w-sm mb-8 leading-relaxed">
          {t.welcomeSubtitleClean}
        </p>

        {/* Action Buttons Section */}
        <div className="w-full space-y-3.5">
          {/* 2. Prominent "Continue with Google" button */}
          <button
            type="button"
            onClick={() => setShowGoogleModal(true)}
            className="group relative flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3.5 text-sm sm:text-base font-semibold text-[#1F1F1F] shadow-lg shadow-black/40 transition-all hover:bg-[#F1F3F4] active:scale-[0.99] cursor-pointer"
          >
            <GoogleIcon className="h-5 w-5 shrink-0 transition-transform group-hover:scale-105" />
            <span>{t.continueWithGoogle}</span>
          </button>

          {/* 3. Subtle "OR" divider */}
          <div className="relative flex items-center justify-center py-2">
            <div className="w-full border-t border-white/[0.1]" />
            <span className="absolute bg-[#0B0D10] px-3 text-[11px] font-semibold tracking-wider text-[#5E6368] uppercase">
              {t.orDivider}
            </span>
          </div>

          {/* 4. Secondary "Continue as Guest" button */}
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="group flex w-full items-center justify-between rounded-2xl border border-white/[0.1] bg-white/[0.04] p-3.5 text-start transition-all hover:border-white/[0.18] hover:bg-white/[0.07] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="text-sm font-medium text-white group-hover:text-white">
                {t.continueAsGuest}
              </span>
              <span className="text-[11px] text-[#8AB4F8] mt-0.5 flex items-center gap-1">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{t.guestDailyLimitTag}</span>
              </span>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.04] text-[#9AA0A6] transition-colors group-hover:bg-white/[0.08] group-hover:text-white">
              <ArrowIcon className="h-4 w-4" />
            </div>
          </button>
        </div>

        {/* Security / Safe seal */}
        <div className="mt-6 flex items-center gap-1.5 text-[11px] text-[#5E6368]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#8AB4F8]/70" />
          <span>
            {isRtl
              ? 'تشفير AES-GCM محلي • خصوصية تامة • بدون إعلانات'
              : 'AES-GCM encrypted • 100% private • Zero telemetry'}
          </span>
        </div>
      </div>

      {/* 5. Small Footer Text with Terms & Privacy Policy */}
      <div className="relative z-10 mx-auto mt-6 w-full max-w-sm sm:max-w-md text-center">
        <p className="text-[11px] text-[#5E6368] leading-relaxed">
          {t.termsNotice}{' '}
          <button
            type="button"
            onClick={() => setLegalModalType('terms')}
            className="text-[#8AB4F8] underline underline-offset-2 hover:text-[#A8C7FA] transition-colors cursor-pointer"
          >
            {t.termsOfService}
          </button>{' '}
          {t.andWord}{' '}
          <button
            type="button"
            onClick={() => setLegalModalType('privacy')}
            className="text-[#8AB4F8] underline underline-offset-2 hover:text-[#A8C7FA] transition-colors cursor-pointer"
          >
            {t.privacyPolicy}
          </button>
          .
        </p>
        <p className="mt-2 text-[10px] text-[#525760]">
          Developed by Rayan Samah | Zynex AI · Independent AI Project
        </p>
      </div>

      {/* Google Sign-In Dialog Modal */}
      <GoogleSignInModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        onSuccess={(session) => {
          setShowGoogleModal(false);
          onGoogleSignInSuccess(session);
        }}
        t={t}
        isRtl={isRtl}
      />

      {/* Legal Dialog Modal */}
      {legalModalType && (
        <LegalModal
          type={legalModalType}
          onClose={() => setLegalModalType(null)}
          t={t}
          isRtl={isRtl}
        />
      )}
    </div>
  );
};
