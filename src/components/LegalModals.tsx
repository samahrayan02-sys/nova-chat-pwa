import React from 'react';
import { X, Shield, FileText, Check } from 'lucide-react';
import type { TranslationStrings } from '../i18n/languages';

interface LegalModalProps {
  type: 'terms' | 'privacy';
  onClose: () => void;
  t: TranslationStrings;
  isRtl?: boolean;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  type,
  onClose,
  t,
  isRtl = false,
}) => {
  const isTerms = type === 'terms';
  const title = isTerms ? t.termsModalTitle : t.privacyModalTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#12151B] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        onClick={(e) => e.stopPropagation()}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 bg-[#0B0D10]/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8AB4F8]/10 text-[#8AB4F8] border border-[#8AB4F8]/20">
              {isTerms ? <FileText className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            </div>
            <h2 id="legal-modal-title" className="text-base font-semibold text-white">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed text-[#C4C7C5] space-y-4">
          {isTerms ? (
            isRtl ? (
              <>
                <div>
                  <h3 className="font-semibold text-white mb-1">١. قبول الشروط</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    باستخدامك لتطبيق Nova Chat، فإنك توافق على الالتزام بهذه الشروط وبسياسات الاستخدام العادل. إذا كنت لا توافق، يرجى التوقف عن استخدام التطبيق.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٢. الاستخدام العادل والحدود اليومية</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    يوفّر التطبيق رصيداً مجانياً قدره ٢٠ رسالة يومياً لكل مستخدم مجاني لضمان استقرار الخدمة للجميع. يُحظر تماماً أي محاولة لإرسال رسائل آلية أو هجمات حجب الخدمة.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٣. المسؤولية عن المحتوى والذكاء الاصطناعي</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    الردود يتم توليدها بواسطة نماذج الذكاء الاصطناعي المتقدمة. على الرغم من دقتها العالية، يجب على المستخدم التحقق من أي معلومات هامة أو قرارات مالية أو طبية.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٤. الملكية الفكرية والمشروع المستقل</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    تطبيق Nova Chat هو مشروع ذكاء اصطناعي مستقل (Independent AI Project) تم تطويره وإدارته بواسطة Rayan Samah | Zynex AI، وليس كياناً تجارياً أو شركة مسجلة. يحتفظ المستخدم بحقوق ملكية نصوصه والمخرجات التي يولدها لأغراضه الشخصية والمهنية.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h3 className="font-semibold text-white mb-1">1. Acceptance of Terms</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    By accessing or using Nova Chat, you agree to be bound by these Terms of Service. If you do not agree with any part, please refrain from using the application.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">2. Fair Use & Daily Allowance</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Nova Chat provides a free allocation of 20 messages per day per user to ensure reliable, high-speed access for everyone. Automated scraping, abuse, or spam is strictly prohibited.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">3. AI Outputs & Accuracy</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Responses are generated in real-time by cutting-edge neural models. While highly accurate, users should verify critical information, code, medical, or financial matters independently.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">4. Independent Project & Intellectual Property</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Nova Chat is an independent AI software project — Developed by Rayan Samah | Zynex AI — and is not an incorporated business entity. You retain full ownership of the prompts, media, and outputs generated through your individual sessions.
                  </p>
                </div>
              </>
            )
          ) : (
            isRtl ? (
              <>
                <div>
                  <h3 className="font-semibold text-white mb-1">١. الخصوصية أولاً وبدون تتبع</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    نحن لا نبيع أو نشارك أو نجمع بياناتك الشخصية لأي أغراض إعلانية. لا توجد برمجيات تتبع خفية أو إعلانات مزعجة.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٢. التخزين المحلي الآمن على جهازك</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    يتم حفظ جميع سجلات المحادثات والمسودات وإعداداتك محلياً على جهازك الخاص داخل المتصفح (IndexedDB و localStorage) للعمل بسلاسة حتى بدون إنترنت. يمكنك حذفها بالكامل في أي وقت بنقرة واحدة.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٣. تشفير المفاتيح والبيانات الحساسة</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    إذا قمت بإدخال مفتاح API بديل، فإنه يتم تشفيره محلياً باستخدام تقنية WebCrypto AES-GCM 256-bit قبل حفظه، ولا يُستخدم إلا عبر بروتوكول HTTPS المشفر.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٤. القياسات الحيوية (البصمة)</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    عند استخدام قفل البصمة أو التعرف على الوجه، تتم العملية بالكامل داخل عتاد جهازك الآمن عبر WebAuthn القياسية، ولا يمكن للتطبيق أو خوادمه الوصول لبياناتك البيومترية.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">٥. المشروع المستقل والتواصل</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    تم تطوير Nova Chat بواسطة Rayan Samah | Zynex AI (مشروع ذكاء اصطناعي مستقل). للاستفسارات وطلبات الخصوصية، يرجى استخدام وسيلة التواصل الرسمية:{' '}
                    <span className="font-medium text-[#8AB4F8]" dir="ltr">
                      [Support Email Placeholder: insert your real support email before store release]
                    </span>
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h3 className="font-semibold text-white mb-1">1. Zero Tracking & Privacy First</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Nova Chat is built with a strict privacy-first foundation. We do not sell, harvest, or monetize your prompts, images, or conversation history with third-party advertisers.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">2. Local Device Storage</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Your chat sessions, drafts, cached preferences, and usage counters are stored locally within your device&apos;s browser storage (IndexedDB and localStorage) so history stays available offline. You can clear them anytime in Settings.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">3. AES-GCM 256-bit Encryption</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Optional custom API keys are encrypted on-device via WebCrypto AES-GCM before storage. They are only transmitted over encrypted TLS connections when authenticating model requests.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">4. Hardware-Level Biometrics</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Biometric locking uses the W3C WebAuthn standard. Fingerprint or Face ID verification is validated strictly within your device&apos;s secure enclave and never transmitted.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-1">5. Independent Project & Contact</h3>
                  <p className="text-[#9AA0A6] text-[13px]">
                    Developed by Rayan Samah | Zynex AI (Independent AI Project). For privacy questions or support inquiries, contact:{' '}
                    <span className="font-medium text-[#8AB4F8]">
                      [Support Email Placeholder: insert your real support email before store release]
                    </span>
                  </p>
                </div>
              </>
            )
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-white/[0.08] px-5 py-3.5 bg-[#0B0D10]/50">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl bg-white/[0.08] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.14] cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{t.close}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
