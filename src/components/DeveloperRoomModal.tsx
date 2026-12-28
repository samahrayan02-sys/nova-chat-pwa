import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Check,
  Download,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  RotateCcw,
  ScanFace,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  clearFaceVault,
  compareFaceDescriptors,
  enrollDeveloperFace,
  extractFaceDescriptorFromVideo,
  FACE_MATCH_THRESHOLD,
  loadFaceVault,
  markFaceVerified,
  verifyMasterPin,
  type DeveloperFaceVault,
} from '../lib/faceAuth';
import {
  clearNonEssentialCache,
  exportFullAppBackup,
  getLocalStorageUsageBytes,
  importFullAppBackup,
} from '../lib/storage';
import { PROVIDER_LIST } from '../lib/providers';
import type {
  ChatSession,
  LocalMetrics,
  ProviderId,
  PublicSystemConfig,
  UpdateLogEntry,
} from '../types';

interface DeveloperRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  localMetrics: LocalMetrics;
  sessions: ChatSession[];
  imageCount: number;
  dailyUsed: number;
  dailyLimit: number;
  isUnlimited: boolean;
  activeProvider: ProviderId;
  activeModel: string;
  hasOwnApiKey: boolean;
  systemConfig: PublicSystemConfig;
  updates: UpdateLogEntry[];
  onConfigUpdated: (config: PublicSystemConfig, publishedUpdates: UpdateLogEntry[]) => void;
  onResetLocalQuota: () => void;
  onResetLocalMetrics: () => void;
  onReloadFromBackup: () => void;
}

type DevTab = 'analytics' | 'logs' | 'controls' | 'updates' | 'face';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}

export function DeveloperRoomModal({
  isOpen,
  onClose,
  localMetrics,
  sessions,
  imageCount,
  dailyUsed,
  dailyLimit,
  isUnlimited,
  activeProvider,
  activeModel,
  hasOwnApiKey,
  systemConfig,
  updates,
  onConfigUpdated,
  onResetLocalQuota,
  onResetLocalMetrics,
  onReloadFromBackup,
}: DeveloperRoomModalProps) {
  const [vault, setVault] = useState<DeveloperFaceVault | null>(() => loadFaceVault());
  const [unlocked, setUnlocked] = useState(false);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Setup / verify inputs
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [authMode, setAuthMode] = useState<'face' | 'pin'>('face');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authOk, setAuthOk] = useState(false);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<DevTab>('analytics');
  const [draftConfig, setDraftConfig] = useState<PublicSystemConfig>(systemConfig);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [pushVersion, setPushVersion] = useState('1.2.1');
  const [pushTitle, setPushTitle] = useState('تحديث مباشر للنظام');
  const [pushNotes, setPushNotes] = useState('تم تطبيق تحديثات جديدة وإصلاحات من غرفة المطور.');
  const [expandedChatId, setExpandedChatId] = useState<string | null>(null);
  const [resetPinInput, setResetPinInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('واجهة الكاميرا غير مدعومة على هذا الجهاز. استخدم رمز PIN الرئيسي بدلاً من ذلك.');
      setAuthMode('pin');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'تم رفض الإذن للوصول إلى الكاميرا أو أنها غير متاحة. يمكنك استخدام رمز PIN الرئيسي.',
      );
      if (vault) setAuthMode('pin');
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setUnlocked(false);
      setPinInput('');
      setPinConfirm('');
      setAuthMessage(null);
      setMatchScore(null);
      setActionFeedback(null);
      return;
    }
    const freshVault = loadFaceVault();
    setVault(freshVault);
    setDraftConfig({ ...systemConfig });
    setAuthMode('face');
    if (authMode === 'face') {
      void startCamera();
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => undefined);
    }
  }, [cameraActive]);

  useEffect(() => {
    if (isOpen && !unlocked && authMode === 'face' && !cameraActive && !cameraError) {
      void startCamera();
    }
    if (authMode === 'pin' || unlocked) {
      stopCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authMode, unlocked]);

  if (!isOpen) return null;

  // First-time Face + Master Setup PIN Enrollment
  const handleEnrollFace = async () => {
    setAuthMessage(null);
    setAuthOk(false);
    if (pinInput.trim().length < 6) {
      setAuthMessage('يرجى تعيين رمز PIN رئيسي مكون من 6 خانات على الأقل.');
      return;
    }
    if (pinInput.trim() !== pinConfirm.trim()) {
      setAuthMessage('رمزا PIN المدخلان غير متطابقين.');
      return;
    }

    setBusy(true);
    try {
      let descriptor: number[] = [];
      let thumbDataUrl = '';
      if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
        const extracted = extractFaceDescriptorFromVideo(videoRef.current);
        descriptor = extracted.descriptor;
        thumbDataUrl = extracted.thumbDataUrl;
      } else {
        // Fallback descriptor when no camera exists on device
        descriptor = new Array(24).fill(0.2);
      }

      const saved = await enrollDeveloperFace({
        pin: pinInput.trim(),
        descriptor,
        thumbDataUrl,
      });
      setVault(saved);
      setPinInput('');
      setPinConfirm('');
      setAuthOk(true);
      setUnlocked(true);
      stopCamera();
    } finally {
      setBusy(false);
    }
  };

  // Subsequent Live Face Verification
  const handleVerifyFace = () => {
    if (!vault || !videoRef.current || !cameraActive) {
      setAuthMessage('قم بتشغيل الكاميرا أو تحقق باستخدام رمز PIN الرئيسي.');
      return;
    }
    setBusy(true);
    setAuthMessage(null);
    try {
      const { descriptor } = extractFaceDescriptorFromVideo(videoRef.current);
      const similarity = compareFaceDescriptors(vault.descriptor, descriptor);
      const pct = Math.round(similarity * 100);
      setMatchScore(pct);
      if (similarity >= FACE_MATCH_THRESHOLD) {
        markFaceVerified();
        setAuthOk(true);
        setAuthMessage(`تم التحقق من الوجه بنجاح (تطابق ${pct}%). جاري فتح الغرفة...`);
        stopCamera();
        window.setTimeout(() => setUnlocked(true), 450);
      } else {
        setAuthOk(false);
        setAuthMessage(
          `نسبة تطابق الوجه ${pct}% أقل من الحد المطلوب (${Math.round(FACE_MATCH_THRESHOLD * 100)}%). يرجى التواجد في إضاءة جيدة أو استخدام رمز PIN الرئيسي.`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  // Fallback Master PIN Unlock
  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setAuthMessage(null);
    try {
      const ok = await verifyMasterPin(pinInput);
      if (ok) {
        setPinInput('');
        setAuthOk(true);
        stopCamera();
        setUnlocked(true);
      } else {
        setAuthOk(false);
        setAuthMessage('رمز PIN الرئيسي غير صحيح.');
      }
    } finally {
      setBusy(false);
    }
  };

  // Push live app update & persist config
  const handlePushUpdate = () => {
    const newEntry: UpdateLogEntry = {
      id: `upd-${Date.now()}`,
      version: pushVersion.trim() || '1.2.1',
      title: pushTitle.trim() || 'تحديث مباشر للنظام',
      notes: pushNotes.trim() || 'تم نشر إعدادات جديدة من غرفة المطور.',
      category: 'feature',
      published: true,
      createdAt: new Date().toISOString(),
    };
    const nextUpdates = [newEntry, ...updates];
    onConfigUpdated(draftConfig, nextUpdates);
    setActionFeedback(`تم نشر التحديث v${newEntry.version} بنجاح عبر كافة أرجاء Nova Chat.`);
  };

  const handleSaveConfig = () => {
    onConfigUpdated(draftConfig, updates);
    setActionFeedback('تم حفظ الإعدادات وتطبيقها مباشرة (تمت مزامنة وضع الصيانة والحدود).');
  };

  const handleExportJson = () => {
    const json = exportFullAppBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nova-chat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setActionFeedback('تم تصدير ملف النسخة الاحتياطية الكاملة (JSON) بنجاح.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importFullAppBackup(String(reader.result || ''));
      if (res.ok) {
        onReloadFromBackup();
        setActionFeedback(`تم استيراد ${res.keysImported} سجل بيانات بنجاح.`);
      } else {
        setActionFeedback(res.error || 'فشل استيراد البيانات.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetFaceVault = async () => {
    const ok = await verifyMasterPin(resetPinInput);
    if (!ok) {
      setActionFeedback('أدخل رمز PIN الرئيسي الصحيح لإعادة ضبط قفل الوجه.');
      return;
    }
    clearFaceVault();
    setVault(null);
    setResetPinInput('');
    setUnlocked(false);
    setActionFeedback(null);
    setAuthMessage('تم مسح بيانات الوجه المرجعية. أكمل الإعداد لتسجيل وجه جديد.');
    void startCamera();
  };

  const storageUsage = getLocalStorageUsageBytes();
  const avgLatency =
    localMetrics.latencySamples > 0
      ? Math.round(localMetrics.totalLatencyMs / localMetrics.latencySamples)
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm" dir="rtl">
      <div
        className="flex h-[min(740px,92vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0F1217] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="غرفة المطور"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ScanFace className="h-4 w-4 text-[#8AB4F8]" />
            <h2 className="font-display text-base font-semibold text-white">
              غرفة المطور · Rayan Samah | Zynex AI
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {unlocked && (
              <button
                type="button"
                onClick={() => {
                  setUnlocked(false);
                  setAuthMode('face');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[#9AA0A6] hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>قفل</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق غرفة المطور"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* FACE VERIFICATION GATE */}
        {!unlocked ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6">
            <div className="w-full max-w-md space-y-5">
              <div className="text-center">
                <h3 className="font-display text-xl font-semibold text-white">
                  {vault ? 'التحقق المباشر من الوجه' : 'إعداد قفل الوجه للمطور'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9AA0A6]">
                  {vault
                    ? 'وجّه وجهك داخل الإطار البيضاوي لفتح غرفة المطور بأمان.'
                    : 'التقط صورة مرجعية لوجهك واحمِها برمز PIN رئيسي لمنع أي شخص آخر من تعديلها.'}
                </p>
              </div>

              {/* Camera frame */}
              {authMode === 'face' && (
                <div className="relative mx-auto aspect-square w-56 overflow-hidden rounded-full border-2 border-[#8AB4F8]/50 bg-[#0B0D10]">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#0B0D10]/92 p-4 text-center text-xs text-[#9AA0A6]">
                      <Camera className="h-7 w-7 text-[#6E7681]" />
                      <span className="leading-snug">{cameraError || 'جاري تشغيل الكاميرا...'}</span>
                      {cameraError && (
                        <button
                          type="button"
                          onClick={() => void startCamera()}
                          className="rounded-lg border border-white/[0.15] bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white hover:bg-white/[0.12] cursor-pointer"
                        >
                          إعادة محاولة الكاميرا
                        </button>
                      )}
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-white/35"
                    aria-hidden="true"
                  />
                </div>
              )}

              {matchScore !== null && authMode === 'face' && (
                <div className="text-center font-mono text-xs tabular-nums text-[#C4C9D0]">
                  نسبة التطابق: {matchScore}% (الحد الأدنى المطلوب {Math.round(FACE_MATCH_THRESHOLD * 100)}%)
                </div>
              )}

              {/* FIRST-TIME SETUP */}
              {!vault ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="رمز PIN الرئيسي (6+ خانات)"
                      className="rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6E7681] focus:border-[#8AB4F8] focus:outline-none"
                    />
                    <input
                      type="password"
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value)}
                      placeholder="تأكيد رمز PIN"
                      className="rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6E7681] focus:border-[#8AB4F8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleEnrollFace()}
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8AB4F8] px-4 py-2.5 text-sm font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                    <span>
                      {cameraActive ? 'التقاط الوجه وحفظ القفل' : 'حفظ قفل رمز PIN الرئيسي'}
                    </span>
                  </button>
                </div>
              ) : authMode === 'face' ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleVerifyFace}
                    disabled={busy || !cameraActive}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8AB4F8] px-4 py-2.5 text-sm font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] disabled:opacity-50 cursor-pointer"
                  >
                    <ScanFace className="h-4 w-4" />
                    <span>التحقق من الوجه وفتح الغرفة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('pin');
                      setAuthMessage(null);
                    }}
                    className="w-full py-1.5 text-xs text-[#9AA0A6] underline underline-offset-4 hover:text-white cursor-pointer"
                  >
                    استخدام رمز PIN الرئيسي بدلاً من ذلك
                  </button>
                </div>
              ) : (
                <form onSubmit={handleVerifyPin} className="space-y-3">
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="أدخل رمز PIN الرئيسي"
                    autoFocus
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6E7681] focus:border-[#8AB4F8] focus:outline-none"
                    required
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8AB4F8] px-4 py-2.5 text-sm font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="h-4 w-4" />
                    <span>فتح الغرفة برمز PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('face');
                      setCameraError(null);
                      setAuthMessage(null);
                      void startCamera();
                    }}
                    className="w-full py-1.5 text-xs text-[#9AA0A6] underline underline-offset-4 hover:text-white cursor-pointer"
                  >
                    الرجوع إلى الكاميرا المباشرة
                  </button>
                </form>
              )}

              {authMessage && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-center text-xs ${
                    authOk
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/25 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  {authMessage}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* AUTHENTICATED DEVELOPER ROOM DASHBOARD */
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
            <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/[0.08] p-2.5 sm:w-48 sm:flex-col sm:border-s sm:border-b-0">
              {[
                { id: 'analytics' as DevTab, label: 'الإحصائيات المباشرة', icon: Activity },
                { id: 'logs' as DevTab, label: 'سجل المحادثات', icon: MessageSquare },
                { id: 'controls' as DevTab, label: 'التحكم والإعدادات', icon: SlidersHorizontal },
                { id: 'updates' as DevTab, label: 'نشر تحديث', icon: Sparkles },
                { id: 'face' as DevTab, label: 'قفل الوجه و PIN', icon: KeyRound },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setActionFeedback(null);
                    }}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white/[0.09] text-white'
                        : 'text-[#9AA0A6] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {actionFeedback && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{actionFeedback}</span>
                </div>
              )}

              {/* ANALYTICS */}
              {tab === 'analytics' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      إحصائيات التطبيق المباشرة
                    </h3>
                    <p className="mt-1 text-xs text-[#9AA0A6]">
                      القياسات الحية، حالة الـ API النشط، استهلاك الحصة اليومية، والمساحة التخزينية المستخدمة.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                      { label: 'إجمالي الرسائل', value: localMetrics.totalMessagesSent },
                      {
                        label: 'الحصة اليومية',
                        value: isUnlimited
                          ? 'غير محدود'
                          : `${Math.max(0, dailyLimit - dailyUsed)}/${dailyLimit}`,
                      },
                      { label: 'المحادثات المحفوظة', value: sessions.length },
                      { label: 'الصور المُنشأة', value: imageCount || localMetrics.totalImagesGenerated },
                      { label: 'متوسط سرعة الرد', value: avgLatency ? `${avgLatency} مللي ثانية` : '—' },
                      { label: 'وضع مفتاح API', value: hasOwnApiKey ? 'مفتاح خاص' : 'المفتاح المدمج' },
                      { label: 'المساحة المستخدمة', value: formatBytes(storageUsage.totalBytes) },
                      { label: 'الأخطاء المسجلة', value: localMetrics.totalErrors },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-white/[0.07] bg-[#141820] p-3.5">
                        <div className="text-[11.5px] text-[#9AA0A6]">{s.label}</div>
                        <div className="mt-1.5 font-mono text-lg font-semibold text-white tabular-nums truncate">
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.07] bg-[#141820] text-xs">
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-[#9AA0A6]">المزوّد النشط</span>
                      <span className="font-medium text-white capitalize">{activeProvider}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-[#9AA0A6]">النموذج المحدد</span>
                      <span className="font-mono text-[#8AB4F8]" dir="ltr">{activeModel}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-[#9AA0A6]">وضع الصيانة</span>
                      <span className={systemConfig.maintenanceMode ? 'text-amber-400 font-medium' : 'text-emerald-400 font-medium'}>
                        {systemConfig.maintenanceMode ? 'مفعّل (المحادثات متوقفة)' : 'معطّل (الخدمة تعمل طبيعياً)'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* CHAT LOGS */}
              {tab === 'logs' && (
                <div className="space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    سجل المحادثات المباشر ({sessions.length})
                  </h3>
                  {sessions.length === 0 ? (
                    <p className="text-sm text-[#6E7681]">لا توجد سجلات محادثات محفوظة حتى الآن.</p>
                  ) : (
                    <div className="space-y-2">
                      {sessions.map((s) => {
                        const expanded = expandedChatId === s.id;
                        return (
                          <div
                            key={s.id}
                            className="rounded-xl border border-white/[0.07] bg-[#141820] overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedChatId(expanded ? null : s.id)}
                              className="flex w-full items-center justify-between px-4 py-3 text-start cursor-pointer hover:bg-white/[0.03]"
                            >
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">
                                  {s.title}
                                </div>
                                <div className="text-[11px] text-[#6E7681] tabular-nums">
                                  {s.messages.length} رسائل · {new Date(s.updatedAt).toLocaleString('ar-EG')}
                                </div>
                              </div>
                              <span className="text-xs text-[#8AB4F8] shrink-0 font-medium">
                                {expanded ? 'إخفاء التفاصيل' : 'معاينة السجل'}
                              </span>
                            </button>
                            {expanded && (
                              <div className="max-h-56 space-y-2 overflow-y-auto border-t border-white/[0.06] bg-[#0B0D10] p-3 text-xs">
                                {s.messages.map((m) => (
                                  <div key={m.id} className="space-y-0.5">
                                    <div className="font-mono text-[10.5px] uppercase text-[#6E7681]">
                                      {m.role === 'user' ? 'المستخدم' : 'المساعد'} {m.model ? `· ${m.model}` : ''}
                                    </div>
                                    <div className="text-[#C4C9D0] whitespace-pre-wrap line-clamp-4">
                                      {m.error ? `[خطأ ${m.error.code}] ${m.error.message}` : m.content}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* CONTROLS & BACKUP */}
              {tab === 'controls' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                        الحد اليومي لرسائل الدردشة (لكل مستخدم)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={draftConfig.dailyMessageLimit}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            dailyMessageLimit: Math.max(1, Number(e.target.value) || 20),
                          })
                        }
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#8AB4F8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                        المزوّد الافتراضي
                      </label>
                      <select
                        value={draftConfig.defaultProvider}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            defaultProvider: e.target.value as ProviderId,
                          })
                        }
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 text-sm text-white focus:border-[#8AB4F8] focus:outline-none"
                      >
                        {PROVIDER_LIST.map((p) => (
                          <option key={p.id} value={p.id} className="bg-[#13161B]">
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                        الحد اليومي لجولات التحدث المباشر (صوت)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={draftConfig.dailyVoiceLimit ?? 5}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            dailyVoiceLimit: Math.max(1, Number(e.target.value) || 5),
                          })
                        }
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#8AB4F8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                        الحد اليومي لثواني التحدث المباشر
                      </label>
                      <input
                        type="number"
                        min={30}
                        max={3600}
                        value={draftConfig.dailyVoiceSecondsLimit ?? 180}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            dailyVoiceSecondsLimit: Math.max(30, Number(e.target.value) || 180),
                          })
                        }
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#8AB4F8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                        حد الوسائط اليومي (صور / ملفات / تصوير كاميرا)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={draftConfig.dailyMediaLimit ?? 4}
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            dailyMediaLimit: Math.max(1, Number(e.target.value) || 4),
                          })
                        }
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#8AB4F8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2.5 text-sm text-[#E8EAED] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draftConfig.enableImageGeneration)}
                        onChange={(e) =>
                          setDraftConfig({ ...draftConfig, enableImageGeneration: e.target.checked })
                        }
                        className="rounded accent-[#8AB4F8]"
                      />
                      <span>تفعيل ميزة إنشاء الصور (وضع Pollinations الاختياري)</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-sm text-[#E8EAED] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.maintenanceMode}
                        onChange={(e) =>
                          setDraftConfig({ ...draftConfig, maintenanceMode: e.target.checked })
                        }
                        className="rounded accent-[#8AB4F8]"
                      />
                      <span>تفعيل وضع الصيانة (إيقاف إرسال الرسائل الجديدة مؤقتاً لجميع المستخدمين)</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleSaveConfig}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#8AB4F8] px-4 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>حفظ الإعدادات</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onResetLocalQuota();
                        setActionFeedback('تمت إعادة تعيين عدادات المحادثة والصوت والصور اليومية.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.09] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>إعادة تعيين عدادات الرسائل</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        clearNonEssentialCache();
                        onResetLocalMetrics();
                        setActionFeedback('تم مسح الذاكرة المؤقتة وبيانات التيليميتري بنجاح.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.09] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>مسح الذاكرة المؤقتة</span>
                    </button>
                  </div>

                  <div className="border-t border-white/[0.08] pt-5 space-y-3">
                    <h4 className="text-xs font-semibold text-white">بيانات التطبيق الكاملة (نسخة احتياطية JSON)</h4>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.09] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>تصدير البيانات (JSON)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.09] cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>استيراد البيانات (JSON)</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json"
                        onChange={handleImportFile}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PUSH UPDATE */}
              {tab === 'updates' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      نشر تحديث فوري للتطبيق
                    </h3>
                    <p className="mt-1 text-xs text-[#9AA0A6]">
                      انشر إشعار تحديث يظهر فوراً لجميع المستخدمين في قائمة الإعدادات &gt; سجل التحديثات.
                    </p>
                  </div>

                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#141820] p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={pushVersion}
                        onChange={(e) => setPushVersion(e.target.value)}
                        placeholder="رقم الإصدار (مثال: 1.2.1)"
                        className="rounded-lg border border-white/[0.1] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-white focus:border-[#8AB4F8] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={pushTitle}
                        onChange={(e) => setPushTitle(e.target.value)}
                        placeholder="عنوان التحديث"
                        className="rounded-lg border border-white/[0.1] bg-[#0B0D10] px-3 py-2 text-xs text-white focus:border-[#8AB4F8] focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={pushNotes}
                      onChange={(e) => setPushNotes(e.target.value)}
                      placeholder="تفاصيل وملاحظات التحديث الجديد..."
                      className="w-full resize-none rounded-lg border border-white/[0.1] bg-[#0B0D10] px-3 py-2 text-xs text-white focus:border-[#8AB4F8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handlePushUpdate}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#8AB4F8] px-4 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-[#A6C7FA] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>نشر التحديث الآن</span>
                    </button>
                  </div>
                </div>
              )}

              {/* FACE LOCK MANAGEMENT */}
              {tab === 'face' && (
                <div className="space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    صورة الوجه المرجعية ورمز PIN الرئيسي
                  </h3>
                  {vault?.referenceThumb && (
                    <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#141820] p-4">
                      <img
                        src={vault.referenceThumb}
                        alt="وجه المطور المعتمد"
                        className="h-16 w-16 rounded-full object-cover border border-white/15"
                      />
                      <div className="text-xs text-[#9AA0A6] space-y-1">
                        <div className="font-medium text-white">وجه المطور المعتمد والمسجل</div>
                        <div className="tabular-nums">
                          تاريخ التسجيل: {new Date(vault.enrolledAt).toLocaleString('ar-EG')}
                        </div>
                        {vault.lastVerifiedAt && (
                          <div className="tabular-nums">
                            آخر تحقق ناجح: {new Date(vault.lastVerifiedAt).toLocaleString('ar-EG')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 space-y-3">
                    <div className="text-xs font-medium text-red-200">
                      إعادة تسجيل أو مسح قفل الوجه (يتطلب إدخال رمز PIN الرئيسي)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        value={resetPinInput}
                        onChange={(e) => setResetPinInput(e.target.value)}
                        placeholder="رمز PIN الرئيسي"
                        className="rounded-lg border border-white/[0.1] bg-[#0B0D10] px-3 py-2 text-xs text-white focus:border-red-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleResetFaceVault()}
                        className="rounded-lg border border-red-500/30 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/15 cursor-pointer"
                      >
                        إعادة ضبط مرجع الوجه
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
