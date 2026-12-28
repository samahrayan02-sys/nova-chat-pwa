import React, { useEffect, useState, useRef } from 'react';
import { FastForward } from 'lucide-react';
import { NovaEmblem } from './NovaEmblem';
import type { UserSession } from '../types';
import type { TranslationStrings } from '../i18n/languages';

interface CinematicWelcomeIntroProps {
  userSession: UserSession | null;
  language: string;
  isRtl?: boolean;
  t: TranslationStrings;
  onComplete: () => void;
}

export const CinematicWelcomeIntro: React.FC<CinematicWelcomeIntroProps> = ({
  userSession,
  language,
  isRtl = false,
  t,
  onComplete,
}) => {
  const [isExiting, setIsExiting] = useState(false);
  const completedRef = useRef(false);

  // Extract first name if signed in with Google
  const firstName =
    userSession && userSession.provider === 'google' && userSession.name
      ? userSession.name.trim().split(' ')[0]
      : null;

  const isArabic = language === 'ar';

  const greetingLine1 = isArabic
    ? firstName
      ? `مرحباً ${firstName}`
      : 'مرحباً'
    : firstName
    ? `Welcome, ${firstName}`
    : 'Welcome';

  const greetingLine2 = isArabic ? 'مرحباً بك في نوفا شات' : 'Welcome to Nova Chat';

  const handleDismiss = () => {
    if (completedRef.current) return;
    setIsExiting(true);
    setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, 380);
  };

  useEffect(() => {
    // Auto-advance after ~3.2 seconds with fade-out
    const exitTimer = setTimeout(() => {
      handleDismiss();
    }, 3200);

    return () => clearTimeout(exitTimer);
  }, []);

  return (
    <div
      role="region"
      aria-label="Welcome Intro"
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#0B0D10] px-6 py-8 select-none cursor-pointer transition-all duration-400 ease-out ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Inline styles for 60fps GPU animations */}
      <style>{`
        @keyframes aurora1 {
          0%, 100% { transform: translate(0px, 0px) scale(1); opacity: 0.18; }
          50% { transform: translate(30px, -20px) scale(1.15); opacity: 0.28; }
        }
        @keyframes aurora2 {
          0%, 100% { transform: translate(0px, 0px) scale(1); opacity: 0.14; }
          50% { transform: translate(-25px, 25px) scale(1.2); opacity: 0.24; }
        }
        @keyframes logoEntrance {
          0% {
            opacity: 0;
            transform: scale(0.65) translateY(12px);
            filter: blur(10px);
          }
          65% {
            opacity: 1;
            transform: scale(1.05) translateY(-2px);
            filter: blur(0px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: blur(0px);
          }
        }
        @keyframes waveHand {
          0% { transform: rotate(0deg); }
          12% { transform: rotate(18deg); }
          24% { transform: rotate(-10deg); }
          36% { transform: rotate(18deg); }
          48% { transform: rotate(-6deg); }
          60% { transform: rotate(12deg); }
          72% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes textSlideUp1 {
          0% {
            opacity: 0;
            transform: translateY(18px);
            filter: blur(4px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0px);
          }
        }
        @keyframes textSlideUp2 {
          0% {
            opacity: 0;
            transform: translateY(16px);
            filter: blur(3px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0px);
          }
        }
        @keyframes beamProgress {
          0% { width: 0%; opacity: 0.6; }
          80% { width: 85%; opacity: 1; }
          100% { width: 100%; opacity: 0.8; }
        }
        @keyframes pulseAmbientRing {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.18); opacity: 0.75; }
        }
        .anim-aurora-1 {
          animation: aurora1 6s infinite ease-in-out;
        }
        .anim-aurora-2 {
          animation: aurora2 7s infinite ease-in-out;
        }
        .anim-logo-entrance {
          animation: logoEntrance 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .anim-wave {
          display: inline-block;
          transform-origin: 70% 70%;
          animation: waveHand 1.8s infinite ease-in-out;
        }
        .anim-text-1 {
          animation: textSlideUp1 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.35s both;
        }
        .anim-text-2 {
          animation: textSlideUp2 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.6s both;
        }
        .anim-pulse-ring {
          animation: pulseAmbientRing 3.5s infinite ease-in-out;
        }
        .anim-beam {
          animation: beamProgress 3.2s linear forwards;
        }
      `}</style>

      {/* Atmospheric glowing aurora orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Top-center Blue/Cyan Glow */}
        <div className="anim-aurora-1 absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 h-[380px] w-[380px] sm:h-[500px] sm:w-[500px] rounded-full bg-gradient-to-tr from-[#1A73E8] to-[#8AB4F8] blur-[110px]" />
        {/* Bottom-right Accent Glow */}
        <div className="anim-aurora-2 absolute right-[10%] bottom-[20%] h-[280px] w-[280px] sm:h-[400px] sm:w-[400px] rounded-full bg-gradient-to-br from-[#4285F4] to-[#C2E7FF] blur-[100px]" />
        {/* Cinematic dark vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,#0B0D10_85%)]" />
      </div>

      {/* Top bar with subtle Skip button */}
      <div className="relative z-10 flex w-full max-w-lg items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-[#8AB4F8]/70">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#8AB4F8] animate-pulse" />
          <span>Nova Chat</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          className="group flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-[#C4C7C5] transition-all hover:border-white/[0.2] hover:bg-white/[0.1] hover:text-white active:scale-95 cursor-pointer backdrop-blur-md"
        >
          <span>{t.skip}</span>
          <FastForward className="h-3 w-3 text-[#9AA0A6] transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Center Cinematic Card */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        {/* Glowing Logo Container */}
        <div className="relative mb-7 flex items-center justify-center">
          {/* Outer pulsating ambient glow ring */}
          <div className="anim-pulse-ring absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#8AB4F8]/30 via-[#4285F4]/20 to-[#A8C7FA]/30 blur-xl" />

          {/* Logo with scale-and-glow entrance */}
          <div className="anim-logo-entrance relative rounded-3xl p-1.5 border border-white/[0.15] bg-[#12151B]/90 shadow-[0_0_50px_rgba(138,180,248,0.25)] backdrop-blur-md">
            <NovaEmblem size={80} className="rounded-2xl shadow-inner" />
          </div>
        </div>

        {/* Welcome Greeting with Waving Hand 👋 */}
        <div className="anim-text-1 flex items-center justify-center gap-2 mb-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {greetingLine1}
          </h1>
          <span className="anim-wave text-2xl sm:text-3xl select-none" role="img" aria-label="Waving hand">
            👋
          </span>
        </div>

        {/* Subtitle */}
        <p className="anim-text-2 text-base sm:text-lg font-medium text-[#9AA0A6] tracking-wide max-w-xs sm:max-w-md">
          {greetingLine2}
        </p>

        {/* Developer attribution note */}
        <div className="anim-text-2 mt-4 flex flex-col items-center gap-0.5 text-center">
          <p className="text-[11px] font-medium text-[#7C8594] tracking-wide">
            Developed by Rayan Samah | Zynex AI
          </p>
          <span className="text-[10px] text-[#525864] tracking-wider uppercase">
            Independent AI Project
          </span>
        </div>
      </div>

      {/* Bottom glowing progress beam */}
      <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-2 pb-2">
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="anim-beam h-full rounded-full bg-gradient-to-r from-[#8AB4F8] via-[#4285F4] to-[#A8C7FA] shadow-[0_0_12px_rgba(138,180,248,0.8)]" />
        </div>
        <span className="text-[10px] text-[#5E6368] tracking-widest uppercase">
          {isArabic ? 'اضغط للمتابعة الفورية' : 'Tap anywhere to start'}
        </span>
      </div>
    </div>
  );
};
