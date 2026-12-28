import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { isRtlLanguage, WORLD_LANGUAGES, type TranslationStrings } from '../i18n/languages';
import { GoogleIcon } from './GoogleSignInModal';
import { NovaEmblem } from './NovaEmblem';
import { LegalModal } from './LegalModals';
import {
  INDEPENDENT_PROJECT_LABEL,
  PROJECT_DEVELOPED_BY_LINE,
} from '../lib/features';
import { PROVIDER_LIST, PROVIDER_PRESETS } from '../lib/providers';
import { testProviderConnection } from '../lib/aiClient';
import {
  disableBiometricLock,
  enrollBiometricLock,
  isBiometricsAvailable,
  verifyBiometricLock,
} from '../lib/biometrics';
import type {
  ProviderId,
  SettingsTab,
  UpdateLogEntry,
  UserSession,
} from '../types';

export const APP_VERSION = '1.2.0';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab: SettingsTab;
  t: TranslationStrings;
  language: string;
  onChangeLanguage: (code: string) => void;
  provider: ProviderId;
  model: string;
  customBaseUrl: string;
  apiKey: string;
  keyMask: string | null;
  lastTestOk: boolean | null;
  lastTestedAt: number | null;
  onSaveApiSettings: (params: {
    provider: ProviderId;
    model: string;
    customBaseUrl: string;
    newPlainKey?: string;
    lastTestOk?: boolean | null;
    lastTestedAt?: number | null;
  }) => Promise<void>;
  onRemoveApiKey: () => void;
  biometricEnabled: boolean;
  onBiometricChange: (enabled: boolean) => void;
  userSession: UserSession | null;
  oauthAvailable: boolean;
  callbackUrl: string;
  onOAuthConnected: () => Promise<void>;
  onContinueGuest: () => void;
  onSignOut: () => Promise<void>;
  updates: UpdateLogEntry[];
  onClearHistory: () => void;
  onOpenDeveloperRoom: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  initialTab,
  t,
  language,
  onChangeLanguage,
  provider,
  model,
  customBaseUrl,
  apiKey,
  keyMask,
  lastTestOk,
  lastTestedAt,
  onSaveApiSettings,
  onRemoveApiKey,
  biometricEnabled,
  onBiometricChange,
  userSession,
  oauthAvailable,
  callbackUrl,
  onOAuthConnected,
  onContinueGuest,
  onSignOut,
  updates,
  onClearHistory,
  onOpenDeveloperRoom,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [langSearch, setLangSearch] = useState('');

  // API form state
  const [draftProvider, setDraftProvider] = useState<ProviderId>(provider);
  const [draftModel, setDraftModel] = useState(model);
  const [draftBaseUrl, setDraftBaseUrl] = useState(customBaseUrl);
  const [draftKey, setDraftKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [keyUnlocked, setKeyUnlocked] = useState(!biometricEnabled);
  const [savingKey, setSavingKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Biometric state
  const [bioSupported, setBioSupported] = useState<boolean | null>(null);
  const [bioStatus, setBioStatus] = useState<string | null>(null);
  const [bioLoading, setBioLoading] = useState(false);

  // Secret 7-tap version unlock for Developer Room
  const [versionTaps, setVersionTaps] = useState(0);
  const [devUnlockedInSettings, setDevUnlockedInSettings] = useState(false);
  const tapTimerRef = useRef<number | null>(null);

  // OAuth popup state
  const [oauthConnecting, setOauthConnecting] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setDraftProvider(provider);
      setDraftModel(model);
      setDraftBaseUrl(customBaseUrl);
      setDraftKey('');
      setTestResult(null);
      setKeyUnlocked(!biometricEnabled);
      setBioStatus(null);
      setOauthError(null);
      void isBiometricsAvailable().then(setBioSupported);
    }
  }, [isOpen, initialTab, provider, model, customBaseUrl, biometricEnabled]);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    const handleMsg = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        setOauthError(null);
        void onOAuthConnected();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        setOauthError(event.data.error || 'Authentication failed.');
      }
    };
    window.addEventListener('message', handleMsg);
    return () => {
      window.removeEventListener('message', handleMsg);
      stopPolling();
      if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    };
  }, [onOAuthConnected]);

  if (!isOpen) return null;

  const preset = PROVIDER_PRESETS[draftProvider];
  const filteredLanguages = WORLD_LANGUAGES.filter((l) => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.nativeName.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q)
    );
  });

  const handleVersionTap = () => {
    if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    const next = versionTaps + 1;
    if (next >= 7) {
      setVersionTaps(0);
      setDevUnlockedInSettings(true);
      onClose();
      onOpenDeveloperRoom();
      return;
    }
    setVersionTaps(next);
    tapTimerRef.current = window.setTimeout(() => setVersionTaps(0), 2500);
  };

  const handleSelectProvider = (next: ProviderId) => {
    setDraftProvider(next);
    setDraftModel(PROVIDER_PRESETS[next].defaultModel);
    if (next !== 'custom') setDraftBaseUrl('');
    setTestResult(null);
  };

  const handleSaveKey = async () => {
    setSavingKey(true);
    setTestResult(null);
    try {
      await onSaveApiSettings({
        provider: draftProvider,
        model: draftModel.trim() || preset.defaultModel,
        customBaseUrl: draftBaseUrl.trim(),
        newPlainKey: draftKey.trim() || undefined,
      });
      setDraftKey('');
      setTestResult({
        ok: true,
        message: 'Saved securely on this device.',
      });
    } finally {
      setSavingKey(false);
    }
  };

  const handleTest = async () => {
    const effectiveKey = draftKey.trim() || apiKey;
    if (draftProvider !== 'gemini' && !effectiveKey) {
      setTestResult({ ok: false, message: 'Enter an API key first to test the connection.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    const res = await testProviderConnection({
      provider: draftProvider,
      apiKey: effectiveKey,
      model: draftModel.trim() || preset.defaultModel,
      customBaseUrl: draftBaseUrl.trim(),
    });
    setTesting(false);
    setTestResult({ ok: res.ok, message: res.message });
    await onSaveApiSettings({
      provider: draftProvider,
      model: draftModel.trim() || preset.defaultModel,
      customBaseUrl: draftBaseUrl.trim(),
      newPlainKey: draftKey.trim() || undefined,
      lastTestOk: res.ok,
      lastTestedAt: Date.now(),
    });
    if (draftKey.trim()) setDraftKey('');
  };

  const handleUnlockApiScreen = async () => {
    const res = await verifyBiometricLock();
    if (res.ok) {
      setKeyUnlocked(true);
      setBioStatus(null);
    } else {
      setBioStatus(res.message);
    }
  };

  const handleToggleBiometrics = async () => {
    setBioLoading(true);
    setBioStatus(null);
    if (biometricEnabled) {
      disableBiometricLock();
      onBiometricChange(false);
      setBioStatus('Biometric lock disabled.');
    } else {
      const res = await enrollBiometricLock(userSession?.name || 'Nova Chat User');
      if (res.ok) {
        onBiometricChange(true);
      }
      setBioStatus(res.message);
    }
    setBioLoading(false);
  };

  const handleOAuthLogin = async () => {
    setOauthError(null);
    setOauthConnecting(true);
    try {
      const resp = await fetch('/api/auth/url', { credentials: 'include' });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        setOauthConnecting(false);
        setOauthError(data.error || 'OAuth 2.0 is not configured yet.');
        return;
      }

      const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        setOauthConnecting(false);
        setOauthError('Popup blocked. Allow popups for this site and try again.');
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        try {
          await onOAuthConnected();
        } catch {
          // Ignore manual close check error
        }
      }, 500);
    } catch {
      setOauthConnecting(false);
      setOauthError('Could not initiate OAuth sign in. You can continue as Guest.');
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof Globe }[] = [
    { id: 'general', label: t.tabGeneral, icon: Globe },
    { id: 'api', label: t.tabApi, icon: KeyRound },
    { id: 'security', label: t.tabSecurity, icon: Fingerprint },
    { id: 'account', label: t.tabAccount, icon: User },
    { id: 'updates', label: t.tabUpdates, icon: Sparkles },
    { id: 'about', label: t.tabAbout, icon: Info },
  ];

  const hasOwnKeySaved = Boolean(apiKey.trim() || keyMask);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div
        className="flex h-[min(690px,92vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#12151B] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-white">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* Tabs sidebar */}
          <div className="flex shrink-0 flex-col justify-between border-b border-white/[0.08] sm:w-52 sm:border-e sm:border-b-0">
            <nav className="flex gap-1 overflow-x-auto p-2.5 sm:flex-col">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

              {devUnlockedInSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDeveloperRoom();
                  }}
                  className="flex items-center gap-2.5 rounded-xl bg-[#8AB4F8]/12 px-3 py-2 text-[13px] font-medium text-[#8AB4F8] whitespace-nowrap cursor-pointer"
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{t.developerRoom}</span>
                </button>
              )}
            </nav>
          </div>

          {/* Content area */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {/* LANGUAGE TAB */}
            {tab === 'general' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.languageLabel}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA0A6]">
                    {t.autoLanguageNote}
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2">
                  <Search className="h-4 w-4 text-[#6E7681]" />
                  <input
                    type="text"
                    value={langSearch}
                    onChange={(e) => setLangSearch(e.target.value)}
                    placeholder={t.languageSearch}
                    className="w-full bg-transparent text-sm text-white placeholder:text-[#6E7681] focus:outline-none"
                  />
                </div>

                <div className="grid max-h-[360px] grid-cols-1 gap-1.5 overflow-y-auto pe-1 sm:grid-cols-2">
                  {filteredLanguages.map((lang) => {
                    const selected = lang.code === language;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => onChangeLanguage(lang.code)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-start transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#8AB4F8]/60 bg-[#8AB4F8]/10 text-white'
                            : 'border-white/[0.06] bg-white/[0.02] text-[#C4C9D0] hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13.5px] font-medium">{lang.nativeName}</div>
                          <div className="truncate text-[11px] text-[#6E7681]">{lang.name}</div>
                        </div>
                        {selected && <Check className="h-4 w-4 shrink-0 text-[#8AB4F8]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/25 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.clearHistory}</span>
                  </button>
                </div>
              </div>
            )}

            {/* API KEY TAB */}
            {tab === 'api' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.singleKeyLabel}
                  </h3>
                  <p className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-[#9AA0A6]">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8AB4F8]" />
                    <span>{t.encryptedLocalNote}</span>
                  </p>
                </div>

                {/* Quota status banner */}
                <div className="rounded-xl border border-white/[0.09] bg-[#0B0D10] px-3.5 py-2.5 text-xs leading-relaxed text-[#C4C9D0]">
                  {hasOwnKeySaved ? t.ownKeyUnlimitedHint : t.usingBuiltInQuotaHint}
                </div>

                {biometricEnabled && !keyUnlocked ? (
                  <div className="rounded-xl border border-white/[0.1] bg-[#0B0D10] p-6 text-center">
                    <Fingerprint className="mx-auto mb-3 h-8 w-8 text-[#8AB4F8]" />
                    <p className="text-sm text-[#E8EAED]">
                      {t.biometricDesc}
                    </p>
                    <div className="mt-4 flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleUnlockApiScreen()}
                        className="rounded-xl bg-[#8AB4F8] px-4 py-2 text-xs font-semibold text-[#0B0D10] cursor-pointer"
                      >
                        {t.unlockApp}
                      </button>
                      <button
                        type="button"
                        onClick={() => setKeyUnlocked(true)}
                        className="text-xs text-[#9AA0A6] underline underline-offset-4 cursor-pointer"
                      >
                        {t.skipUnlock}
                      </button>
                    </div>
                    {bioStatus && <p className="mt-3 text-xs text-amber-300">{bioStatus}</p>}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                          {t.providerLabel}
                        </label>
                        <select
                          value={draftProvider}
                          onChange={(e) => handleSelectProvider(e.target.value as ProviderId)}
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2.5 text-sm text-white focus:border-[#8AB4F8] focus:outline-none"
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
                          {t.modelLabel}
                        </label>
                        {draftProvider === 'custom' ? (
                          <input
                            type="text"
                            value={draftModel}
                            onChange={(e) => setDraftModel(e.target.value)}
                            placeholder="gpt-4o-mini"
                            className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2.5 text-sm text-white placeholder:text-[#6E7681] focus:border-[#8AB4F8] focus:outline-none"
                          />
                        ) : (
                          <select
                            value={draftModel}
                            onChange={(e) => setDraftModel(e.target.value)}
                            className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2.5 text-sm text-white focus:border-[#8AB4F8] focus:outline-none"
                          >
                            {preset.models.map((m) => (
                              <option key={m.id} value={m.id} className="bg-[#13161B]">
                                {m.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    {draftProvider === 'custom' && (
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#9AA0A6]">
                          OpenAI-Compatible Base URL
                        </label>
                        <input
                          type="url"
                          value={draftBaseUrl}
                          onChange={(e) => setDraftBaseUrl(e.target.value)}
                          placeholder="https://your-endpoint.example.com/v1"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2.5 font-mono text-xs text-white placeholder:text-[#6E7681] focus:border-[#8AB4F8] focus:outline-none"
                          dir="ltr"
                        />
                      </div>
                    )}

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-medium text-[#9AA0A6]">
                          {draftProvider === 'gemini'
                            ? 'مفتاح Gemini API بديل للمطوّر / الأدمن (اختياري)'
                            : t.singleKeyLabel}
                        </label>
                        <a
                          href={preset.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] text-[#8AB4F8] hover:underline"
                        >
                          <span>Get {preset.name} key</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-2 focus-within:border-[#8AB4F8]">
                        <input
                          type={showKey ? 'text' : 'password'}
                          value={draftKey}
                          onChange={(e) => setDraftKey(e.target.value)}
                          placeholder={
                            keyMask
                              ? `محفوظ حالياً: ${keyMask} (ألصق مفتاحاً جديداً للاستبدال)`
                              : draftProvider === 'gemini'
                                ? 'AIza... (اتركه فارغاً لاستخدام المفتاح المركزي GEMINI_API_KEY)'
                                : preset.keyPlaceholder
                          }
                          autoComplete="off"
                          spellCheck={false}
                          dir="ltr"
                          className="w-full bg-transparent font-mono text-sm text-white placeholder:text-[#6E7681] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((s) => !s)}
                          aria-label={showKey ? 'Hide key' : 'Show key'}
                          className="text-[#6E7681] hover:text-white cursor-pointer"
                        >
                          {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7681]">
                        <span>{preset.notes}</span>
                        {lastTestedAt && (
                          <span className={lastTestOk ? 'text-emerald-400' : 'text-amber-400'}>
                            {lastTestOk ? 'Last test passed' : 'Last test failed'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleSaveKey()}
                        disabled={savingKey}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#8AB4F8] px-4 py-2 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#A6C7FA] disabled:opacity-50 cursor-pointer"
                      >
                        {savingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        <span>{t.saveKey}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleTest()}
                        disabled={testing}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.09] disabled:opacity-50 cursor-pointer"
                      >
                        {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{t.testConnection}</span>
                      </button>

                      {keyMask && (
                        <button
                          type="button"
                          onClick={onRemoveApiKey}
                          className="ms-auto rounded-xl px-3 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 cursor-pointer"
                        >
                          {t.removeKey}
                        </button>
                      )}
                    </div>

                    {testResult && (
                      <div
                        className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                          testResult.ok
                            ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                            : 'border-red-500/25 bg-red-500/10 text-red-200'
                        }`}
                      >
                        {testResult.ok ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        )}
                        <span>{testResult.message}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* BIOMETRICS TAB */}
            {tab === 'security' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.biometricTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA0A6]">
                    {t.biometricDesc}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-white">
                        Device Biometrics
                      </div>
                      <div className="mt-0.5 text-xs text-[#9AA0A6]">
                        {bioSupported === null
                          ? 'Checking device support...'
                          : bioSupported
                            ? 'Platform authenticator available (Face ID / Touch ID / Windows Hello).'
                            : 'Not detected on this device or browser frame — graceful bypass is active.'}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        biometricEnabled ? 'text-emerald-400' : 'text-[#6E7681]'
                      }`}
                    >
                      {biometricEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleBiometrics()}
                    disabled={bioLoading}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      biometricEnabled
                        ? 'border border-white/[0.12] bg-white/[0.06] text-white hover:bg-white/[0.12]'
                        : 'bg-[#8AB4F8] text-[#0B0D10] hover:bg-[#A6C7FA]'
                    }`}
                  >
                    <Fingerprint className="h-4 w-4" />
                    <span>{biometricEnabled ? t.disableBiometrics : t.enableBiometrics}</span>
                  </button>
                </div>

                {bioStatus && (
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#C4C9D0]">
                    {bioStatus}
                  </div>
                )}
              </div>
            )}

            {/* ACCOUNT TAB */}
            {tab === 'account' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.accountTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA0A6]">
                    {t.accountDesc}
                  </p>
                </div>

                {userSession && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10] p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {userSession.avatarUrl ? (
                        <img
                          src={userSession.avatarUrl}
                          alt={userSession.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[#C4C9D0]">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 truncate text-sm font-semibold text-white">
                          <span>{userSession.name}</span>
                          {userSession.provider === 'google' && (
                            <span className="flex items-center gap-1 rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#8AB4F8]">
                              <GoogleIcon className="h-2.5 w-2.5" />
                              Google
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-[#9AA0A6]">
                          {userSession.provider === 'google'
                            ? `Connected with Google (${userSession.email || 'Google Account'})`
                            : userSession.mode === 'oauth'
                            ? `Connected via GitHub OAuth 2.0${userSession.login ? ` (@${userSession.login})` : ''}`
                            : t.localSession}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#C4C9D0] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer shrink-0"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>{t.signOut}</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleOAuthLogin()}
                    disabled={oauthConnecting}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#E8EAED] disabled:opacity-50 cursor-pointer"
                  >
                    {oauthConnecting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <User className="h-3.5 w-3.5" />
                    )}
                    <span>{oauthConnecting ? 'Connecting...' : t.signInOAuth}</span>
                  </button>

                  {(!userSession || userSession.mode !== 'guest') && (
                    <button
                      type="button"
                      onClick={onContinueGuest}
                      className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.09] cursor-pointer"
                    >
                      {t.continueGuest}
                    </button>
                  )}
                </div>

                {!oauthAvailable && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10] p-3.5 text-xs leading-relaxed text-[#9AA0A6]">
                    <div className="font-medium text-[#E8EAED]">OAuth 2.0 configuration</div>
                    <p className="mt-1">
                      Set <code className="font-mono text-[#D8E2F3]">GITHUB_CLIENT_ID</code> and{' '}
                      <code className="font-mono text-[#D8E2F3]">GITHUB_CLIENT_SECRET</code> in Settings &gt; Secrets with callback URL:
                    </p>
                    <code className="mt-1.5 block overflow-x-auto rounded-lg bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] text-[#8AB4F8]" dir="ltr">
                      {callbackUrl || `${window.location.origin}/auth/callback`}
                    </code>
                  </div>
                )}

                {oauthError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{oauthError}</span>
                  </div>
                )}
              </div>
            )}

            {/* UPDATES TAB */}
            {tab === 'updates' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.updatesTitle}
                  </h3>
                  <p className="mt-1 text-xs text-[#9AA0A6]">
                    {t.updatesDesc}
                  </p>
                </div>

                {updates.length === 0 ? (
                  <p className="text-sm text-[#6E7681]">No published updates yet.</p>
                ) : (
                  <div className="divide-y divide-white/[0.07]">
                    {updates.map((upd) => (
                      <div key={upd.id} className="py-4 first:pt-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E7681]">
                          <span className="font-mono font-medium text-[#8AB4F8] tabular-nums">
                            v{upd.version}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{upd.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(upd.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-white">{upd.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-[#9AA0A6]">{upd.notes}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ABOUT TAB */}
            {tab === 'about' && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#0B0D10] p-4">
                  <div className="shrink-0 rounded-xl border border-white/[0.1] bg-[#12151B] p-1">
                    <NovaEmblem size={44} className="rounded-lg" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-white">
                        {t.appName}
                      </h3>
                      <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#8AB4F8] tabular-nums">
                        v{APP_VERSION}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9AA0A6]">
                      {t.aboutDesc}
                    </p>
                  </div>
                </div>

                {/* Developer Attribution & Independent Project Note */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10] p-4 space-y-2">
                  <div className="text-sm font-semibold text-white">
                    {PROJECT_DEVELOPED_BY_LINE}
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-[#8AB4F8]/20 bg-[#8AB4F8]/10 px-2 py-0.5 text-[11px] font-medium text-[#8AB4F8]">
                    {INDEPENDENT_PROJECT_LABEL}
                  </div>
                  <p className="pt-1 text-xs leading-relaxed text-[#9AA0A6]">
                    {t.independentProjectNote}
                  </p>
                </div>

                {/* Store-Safe Support / Contact Placeholder */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-white">
                    <Mail className="h-3.5 w-3.5 text-[#8AB4F8]" />
                    <span>{t.supportContactLabel}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#9AA0A6]" dir="ltr">
                    {t.supportContactPlaceholder}
                  </p>
                </div>

                {/* Legal & Privacy Links */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#9AA0A6]">{t.legalSectionLabel}</div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLegalModalType('terms')}
                      className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.09] cursor-pointer"
                    >
                      {t.termsOfService}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalModalType('privacy')}
                      className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.09] cursor-pointer"
                    >
                      {t.privacyPolicy}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Persistent footer visible on both mobile and desktop: version (7-tap) + Developer Room lock trigger */}
        <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] bg-[#0F1217] px-5 py-2.5 text-[11.5px] text-[#6E7681]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVersionTap}
              className="font-mono select-none hover:text-[#C4C9D0] transition-colors cursor-pointer"
            >
              v{APP_VERSION}
            </button>
            <span className="hidden sm:inline text-[#5E6368]">· {PROJECT_DEVELOPED_BY_LINE}</span>
            {versionTaps >= 3 && (
              <span className="text-[10.5px] text-[#8AB4F8] tabular-nums">
                {7 - versionTaps}...
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDeveloperRoom();
            }}
            aria-label={t.developerRoom}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11.5px] font-medium text-[#9AA0A6] transition-colors hover:border-white/[0.16] hover:bg-white/[0.07] hover:text-white cursor-pointer"
          >
            <Lock className="h-3 w-3" />
            <span>{t.developerRoom}</span>
          </button>
        </div>
      </div>

      {legalModalType && (
        <LegalModal
          type={legalModalType}
          onClose={() => setLegalModalType(null)}
          t={t}
          isRtl={isRtlLanguage(language)}
        />
      )}
    </div>
  );
}
