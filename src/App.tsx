/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Camera,
  Check,
  Clock,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  Menu,
  Mic,
  Paperclip,
  Pencil,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { getTranslations, isRtlLanguage } from './i18n/languages';
import { PROVIDER_PRESETS } from './lib/providers';
import {
  clearEncryptedApiKey,
  loadEncryptedApiKey,
  maskApiKey,
  saveEncryptedApiKey,
} from './lib/secureStorage';
import { isBiometricLockEnabled } from './lib/biometrics';
import {
  buildNovaSystemInstruction,
  NovaApiError,
  rewriteMessagePositive,
  streamChatCompletion,
} from './lib/aiClient';
import {
  detectSpeechLang,
  getSpeechRecognitionCtor,
  isTtsSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from './lib/speech';
import {
  addVoiceSeconds,
  buildPollinationsImageUrl,
  formatCountdown,
  FREE_IMAGE_DAILY_LIMIT,
  getMsUntilMidnight,
  getTodayDateKey,
  hydrateDraftsFromIDB,
  hydrateQueueFromIDB,
  hydrateSessionsFromIDB,
  incrementDailyQuota,
  incrementFreeImageQuota,
  incrementMediaQuota,
  incrementVoiceTurns,
  isWelcomeSeen,
  loadChatSessions,
  loadDailyQuota,
  loadDraftsMap,
  loadFreeImageQuota,
  loadGeneratedImages,
  loadLastMessageSentAt,
  loadLocalMetrics,
  loadMediaQuota,
  loadPrefs,
  loadQueuedMessages,
  loadStoredUserSession,
  loadVoiceQuota,
  recordErrorMetric,
  recordMessageMetric,
  refundDailyQuota,
  refundMediaQuota,
  resetDailyQuota,
  resetFreeImageQuota,
  resetLocalMetrics,
  resetMediaQuota,
  resetVoiceQuota,
  saveChatSessions,
  saveDraftEntry,
  saveLastMessageSentAt,
  savePrefs,
  saveQueuedMessages,
  saveStoredUserSession,
  setWelcomeSeen,
} from './lib/storage';
import { shareOrCopyText } from './lib/exportShare';
import {
  COOLDOWN_SECONDS,
  DEFAULT_DAILY_CHAT_LIMIT,
  DEFAULT_DAILY_MEDIA_LIMIT,
  DEFAULT_DAILY_VOICE_SECONDS,
  DEFAULT_DAILY_VOICE_TURNS,
  ENABLE_IMAGE_GENERATION_ENV,
  formatDevelopedByLine,
  PROJECT_DEVELOPER_LABEL,
} from './lib/features';
import type {
  ActiveView,
  ChatAttachment,
  ChatMessage,
  ChatSession,
  ComposerDraft,
  DailyQuotaState,
  GeneratedImageItem,
  LocalMetrics,
  ProviderId,
  PublicSystemConfig,
  QueuedMessage,
  SettingsTab,
  UpdateLogEntry,
  UserSession,
  VoiceQuotaState,
} from './types';
import { Sidebar } from './components/Sidebar';
import { NovaEmblem } from './components/NovaEmblem';
import { MarkdownContent } from './components/MarkdownContent';
import { LiveTalkPanel, type LiveTalkStatus } from './components/LiveTalkPanel';
import { OptionalImageCard } from './components/OptionalImageCard';
import { CameraCaptureModal } from './components/CameraCaptureModal';
import { ConnectionBadge, OfflineIndicator, useNetworkStatus } from './components/OfflineIndicator';
import { ExportChatModal } from './components/ExportChatModal';
import { SettingsModal } from './components/SettingsModal';
import { DeveloperRoomModal } from './components/DeveloperRoomModal';
import { BiometricGate } from './components/BiometricGate';
import { WelcomeScreen } from './components/WelcomeScreen';
import { CinematicWelcomeIntro } from './components/CinematicWelcomeIntro';

const CONFIG_OVERRIDE_KEY = 'nova_chat_config_override_v3';
const UPDATES_OVERRIDE_KEY = 'nova_chat_updates_override_v2';

const DEFAULT_PUBLIC_CONFIG: PublicSystemConfig = {
  dailyMessageLimit: DEFAULT_DAILY_CHAT_LIMIT,
  dailyVoiceLimit: DEFAULT_DAILY_VOICE_TURNS,
  dailyVoiceSecondsLimit: DEFAULT_DAILY_VOICE_SECONDS,
  dailyMediaLimit: DEFAULT_DAILY_MEDIA_LIMIT,
  enableImageGeneration: ENABLE_IMAGE_GENERATION_ENV,
  welcomeHeadline: 'How can Nova Chat help you today?',
  welcomeSubtitle: 'Fast, private AI conversations and voice chat in any language.',
  developerName: PROJECT_DEVELOPER_LABEL,
  maintenanceMode: false,
  defaultProvider: 'gemini',
  systemPromptOverride: '',
  allowGuestMode: true,
};

function loadConfigOverride(): PublicSystemConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_OVERRIDE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PublicSystemConfig>;
    const normalizedDev =
      !parsed.developerName || parsed.developerName.trim() === 'Rayan Samah'
        ? PROJECT_DEVELOPER_LABEL
        : parsed.developerName;
    return { ...DEFAULT_PUBLIC_CONFIG, ...parsed, developerName: normalizedDev };
  } catch {
    return null;
  }
}

function loadUpdatesOverride(): UpdateLogEntry[] | null {
  try {
    const raw = localStorage.getItem(UPDATES_OVERRIDE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateLogEntry[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  // Preferences & i18n
  const [language, setLanguage] = useState<string>(() => loadPrefs().language || 'en');
  const t = getTranslations(language);
  const isRtl = isRtlLanguage(language);

  // BYOK single API key (decrypted in memory only)
  const [provider, setProvider] = useState<ProviderId>(() => loadPrefs().provider || 'gemini');
  const [model, setModel] = useState<string>(
    () => loadPrefs().model || PROVIDER_PRESETS.gemini.defaultModel,
  );
  const [customBaseUrl, setCustomBaseUrl] = useState<string>(() => loadPrefs().customBaseUrl || '');
  const [apiKey, setApiKey] = useState<string>('');
  const [keyMask, setKeyMask] = useState<string | null>(null);
  const [lastTestOk, setLastTestOk] = useState<boolean | null>(() => loadPrefs().lastTestOk);
  const [lastTestedAt, setLastTestedAt] = useState<number | null>(() => loadPrefs().lastTestedAt);

  // Biometric lock
  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(() =>
    isBiometricLockEnabled(),
  );
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => isBiometricLockEnabled());

  // Navigation, connectivity & modals
  const { isOnline, justReconnected } = useNetworkStatus();
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('api');
  const [devRoomOpen, setDevRoomOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Chats, drafts, offline queue & Image gallery
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadChatSessions());
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [draftsMap, setDraftsMap] = useState<Record<string, ComposerDraft>>(() => loadDraftsMap());
  const [queuedMessages, setQueuedMessages] = useState<QueuedMessage[]>(() => loadQueuedMessages());
  const [images, setImages] = useState<GeneratedImageItem[]>(() => loadGeneratedImages());

  // Quota & metrics
  const [quota, setQuota] = useState<DailyQuotaState>(() => loadDailyQuota());
  const [voiceQuota, setVoiceQuota] = useState<VoiceQuotaState>(() => loadVoiceQuota());
  const [mediaQuota, setMediaQuota] = useState<DailyQuotaState>(() => loadMediaQuota());
  const [imageQuota, setImageQuota] = useState<DailyQuotaState>(() => loadFreeImageQuota());
  const [resetCountdown, setResetCountdown] = useState<string>(() =>
    formatCountdown(getMsUntilMidnight()),
  );
  const [metrics, setMetrics] = useState<LocalMetrics>(() => loadLocalMetrics());
  const [systemConfig, setSystemConfig] = useState<PublicSystemConfig>(
    () => loadConfigOverride() || DEFAULT_PUBLIC_CONFIG,
  );
  const [updates, setUpdates] = useState<UpdateLogEntry[]>(() => loadUpdatesOverride() || []);
  const [lastSentAt, setLastSentAt] = useState<number>(() => loadLastMessageSentAt());
  const [cooldownSec, setCooldownSec] = useState<number>(() => {
    const last = loadLastMessageSentAt();
    if (!last) return 0;
    const rem = Math.ceil((last + COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
    return rem > 0 ? rem : 0;
  });

  // Account session & First-run Welcome
  const [userSession, setUserSession] = useState<UserSession | null>(() => {
    const saved = loadStoredUserSession();
    if (saved) return saved;
    return {
      mode: 'guest',
      id: 'guest-local',
      name: 'Guest',
      provider: 'guest',
    };
  });
  const [showWelcome, setShowWelcome] = useState<boolean>(() => !isWelcomeSeen());
  const [cinematicIntroSession, setCinematicIntroSession] = useState<UserSession | null>(null);
  const [oauthAvailable, setOauthAvailable] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState('');

  // Composer, streaming, attachments, camera, TTS, rewrite, optional image mode & Live Talk voice overlay
  const [input, setInput] = useState(() => loadDraftsMap()['__new__']?.text || '');
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(
    () => loadDraftsMap()['__new__']?.attachment || null,
  );
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [rewritingMsgId, setRewritingMsgId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [liveTalkOpen, setLiveTalkOpen] = useState(false);
  const [liveTalkStatus, setLiveTalkStatus] = useState<LiveTalkStatus>('idle');
  const [liveTalkMuted, setLiveTalkMuted] = useState(false);
  const [liveTalkTranscript, setLiveTalkTranscript] = useState('');
  const [liveTalkLastReply, setLiveTalkLastReply] = useState('');
  const [liveTalkError, setLiveTalkError] = useState<string | null>(null);
  const [liveTalkSpeechLang, setLiveTalkSpeechLang] = useState<string>('auto');
  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const liveTalkActiveRef = useRef(false);
  const liveTalkMutedRef = useRef(false);
  const liveTalkSpeechLangRef = useRef<string>('auto');
  const liveTalkEchoTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const flushingQueueRef = useRef(false);
  const lastDraftKeyRef = useRef<string>('__new__');
  const draftSaveTimerRef = useRef<number | null>(null);

  // Hidden Developer Room tap counter
  const footerTapRef = useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });

  // Sync HTML lang/dir whenever UI language changes
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [language, isRtl]);

  // Load encrypted API key + hydrate sessions/drafts/queue from IndexedDB on boot
  useEffect(() => {
    void loadEncryptedApiKey().then((plain) => {
      if (plain) {
        setApiKey(plain);
        setKeyMask(maskApiKey(plain));
      }
    });

    void hydrateSessionsFromIDB().then((idbSessions) => {
      if (!idbSessions || idbSessions.length === 0) return;
      setSessions((prev) => {
        const mergedMap = new Map<string, ChatSession>();
        for (const s of idbSessions) mergedMap.set(s.id, s);
        for (const s of prev) {
          const existing = mergedMap.get(s.id);
          if (!existing || s.updatedAt > existing.updatedAt) {
            mergedMap.set(s.id, s);
          }
        }
        const merged = Array.from(mergedMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
        saveChatSessions(merged);
        return merged;
      });
    });

    void hydrateDraftsFromIDB().then((idbDrafts) => {
      if (!idbDrafts || Object.keys(idbDrafts).length === 0) return;
      setDraftsMap((prev) => {
        const next = { ...idbDrafts };
        for (const [k, v] of Object.entries(prev)) {
          if (!next[k] || v.updatedAt > next[k].updatedAt) next[k] = v;
        }
        const currentKey = lastDraftKeyRef.current;
        if (next[currentKey]) {
          setInput((cur) => cur || next[currentKey].text);
          setPendingAttachment((cur) => cur || next[currentKey].attachment || null);
        }
        return next;
      });
    });

    void hydrateQueueFromIDB().then((idbQueue) => {
      if (!idbQueue || idbQueue.length === 0) return;
      setQueuedMessages((prev) => {
        const map = new Map<string, QueuedMessage>();
        for (const q of idbQueue) map.set(q.id, q);
        for (const q of prev) map.set(q.id, q);
        const merged = Array.from(map.values()).sort((a, b) => a.createdAt - b.createdAt);
        saveQueuedMessages(merged);
        return merged;
      });
    });
  }, []);

  // Load public config & OAuth status
  const refreshAuthStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/status', { credentials: 'include' });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        connected: boolean;
        profile: {
          id: string;
          name: string;
          login: string;
          avatarUrl?: string;
          email?: string;
        } | null;
      };
      if (data.connected && data.profile) {
        setUserSession({
          mode: 'oauth',
          id: data.profile.id,
          name: data.profile.name,
          login: data.profile.login,
          email: data.profile.email,
          avatarUrl: data.profile.avatarUrl,
          provider: 'github',
        });
      }
    } catch {
      // Keep local guest session on transient error
    }
  }, []);

  useEffect(() => {
    fetch('/api/public/config')
      .then((r) => r.json())
      .then(
        (d: {
          config?: PublicSystemConfig;
          updates?: UpdateLogEntry[];
          oauthAvailable?: boolean;
          callbackUrl?: string;
        }) => {
          const localCfg = loadConfigOverride();
          if (!localCfg && d.config) {
            setSystemConfig({
              ...DEFAULT_PUBLIC_CONFIG,
              ...d.config,
              dailyMessageLimit: d.config.dailyMessageLimit || 20,
            });
          }
          const localUpds = loadUpdatesOverride();
          if (!localUpds && Array.isArray(d.updates)) {
            setUpdates(d.updates);
          }
          setOauthAvailable(Boolean(d.oauthAvailable));
          if (d.callbackUrl) setCallbackUrl(d.callbackUrl);
        },
      )
      .catch(() => undefined);

    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  // Secret keyboard shortcut Ctrl+Shift+D / Cmd+Shift+D for Developer Room
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDevRoomOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auto-scroll when streaming
  const activeSession = sessions.find((s) => s.id === activeChatId) ?? null;
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages.length, streaming]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const hasOwnApiKey = Boolean(apiKey.trim());
  const isUnlimited = false;
  const dailyLimit = systemConfig.dailyMessageLimit || DEFAULT_DAILY_CHAT_LIMIT;
  const remainingQuota = Math.max(0, dailyLimit - quota.used);
  const quotaPct = Math.min(100, Math.round((remainingQuota / dailyLimit) * 100));
  const isChatQuotaExhausted = remainingQuota <= 0;

  const dailyVoiceLimit = systemConfig.dailyVoiceLimit || DEFAULT_DAILY_VOICE_TURNS;
  const dailyVoiceSecondsLimit = systemConfig.dailyVoiceSecondsLimit || DEFAULT_DAILY_VOICE_SECONDS;
  const remainingVoiceTurns = Math.max(0, dailyVoiceLimit - voiceQuota.turnsUsed);
  const remainingVoiceSeconds = Math.max(0, dailyVoiceSecondsLimit - voiceQuota.secondsUsed);
  const isVoiceQuotaExhausted = remainingVoiceTurns <= 0 || remainingVoiceSeconds <= 0;

  const dailyMediaLimit = systemConfig.dailyMediaLimit || DEFAULT_DAILY_MEDIA_LIMIT;
  const remainingMedia = Math.max(0, dailyMediaLimit - mediaQuota.used);
  const isMediaQuotaExhausted = remainingMedia <= 0;

  const imageGenEnabled = ENABLE_IMAGE_GENERATION_ENV || Boolean(systemConfig.enableImageGeneration);
  const remainingImages = Math.max(0, FREE_IMAGE_DAILY_LIMIT - imageQuota.used);

  useEffect(() => {
    if (!imageGenEnabled && imageMode) setImageMode(false);
  }, [imageGenEnabled, imageMode]);

  useEffect(() => {
    if (isMediaQuotaExhausted && pendingAttachment) {
      setPendingAttachment(null);
    }
  }, [isMediaQuotaExhausted, pendingAttachment]);

  const showNotice = useCallback((msg: string, ms = 2600) => {
    setNotice(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), ms);
  }, []);

  // Automatic midnight reset watcher & live HH:MM:SS countdown
  useEffect(() => {
    const syncClock = () => {
      const today = getTodayDateKey();
      if (quota.dateKey !== today) {
        setQuota(loadDailyQuota());
        saveLastMessageSentAt(0);
        setLastSentAt(0);
        setCooldownSec(0);
      }
      if (voiceQuota.dateKey !== today) {
        setVoiceQuota(loadVoiceQuota());
      }
      if (mediaQuota.dateKey !== today) {
        setMediaQuota(loadMediaQuota());
      }
      if (imageQuota.dateKey !== today) {
        setImageQuota(loadFreeImageQuota());
      }
      setResetCountdown(formatCountdown(getMsUntilMidnight()));
    };

    syncClock();
    const timerMs =
      isChatQuotaExhausted || isVoiceQuotaExhausted || isMediaQuotaExhausted || liveTalkOpen
        ? 1000
        : 15000;
    const id = window.setInterval(syncClock, timerMs);
    return () => window.clearInterval(id);
  }, [
    quota.dateKey,
    voiceQuota.dateKey,
    mediaQuota.dateKey,
    imageQuota.dateKey,
    isChatQuotaExhausted,
    isVoiceQuotaExhausted,
    isMediaQuotaExhausted,
    liveTalkOpen,
  ]);

  // Stop speech/recognition cleanly on unmount
  useEffect(() => {
    return () => {
      liveTalkActiveRef.current = false;
      if (liveTalkEchoTimerRef.current !== null) window.clearTimeout(liveTalkEchoTimerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      stopSpeaking();
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Tick 10-second cooldown timer while active on default built-in key
  useEffect(() => {
    if (isUnlimited || !lastSentAt) {
      setCooldownSec(0);
      return;
    }
    const updateTick = () => {
      const rem = Math.ceil((lastSentAt + COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
      setCooldownSec(rem > 0 ? rem : 0);
    };
    updateTick();
    const remNow = Math.ceil((lastSentAt + COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
    if (remNow <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil((lastSentAt + COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
      if (rem <= 0) {
        setCooldownSec(0);
        window.clearInterval(id);
      } else {
        setCooldownSec(rem);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [lastSentAt, isUnlimited]);

  const persistSessions = (next: ChatSession[]) => {
    setSessions(next);
    saveChatSessions(next);
  };

  // Restore saved draft when switching between conversations / New Chat
  useEffect(() => {
    const key = activeChatId || '__new__';
    if (lastDraftKeyRef.current === key) return;
    lastDraftKeyRef.current = key;
    if (streaming) return;
    const saved = draftsMap[key];
    setInput(saved?.text || '');
    setPendingAttachment(saved?.attachment || null);
  }, [activeChatId, draftsMap, streaming]);

  // Persist current composer text/attachment draft per conversation (debounced)
  useEffect(() => {
    if (streaming) return;
    const key = activeChatId || '__new__';
    if (draftSaveTimerRef.current !== null) window.clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = window.setTimeout(() => {
      const nextMap = saveDraftEntry({
        key,
        text: input,
        attachment: pendingAttachment || undefined,
        updatedAt: Date.now(),
      });
      setDraftsMap(nextMap);
    }, 220);
    return () => {
      if (draftSaveTimerRef.current !== null) window.clearTimeout(draftSaveTimerRef.current);
    };
  }, [activeChatId, input, pendingAttachment, streaming]);

  const draftChatIds = useMemo(() => {
    const set = new Set<string>();
    for (const [key, entry] of Object.entries(draftsMap)) {
      if (key !== '__new__' && (entry.text.trim() || entry.attachment)) {
        set.add(key);
      }
    }
    return set;
  }, [draftsMap]);

  const queuedCountByChat = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of queuedMessages) {
      counts[q.chatId] = (counts[q.chatId] || 0) + 1;
    }
    return counts;
  }, [queuedMessages]);

  const handleChangeLanguage = (code: string) => {
    setLanguage(code);
    const prefs = loadPrefs();
    savePrefs({ ...prefs, language: code });
  };

  const handleSaveApiSettings = async (params: {
    provider: ProviderId;
    model: string;
    customBaseUrl: string;
    newPlainKey?: string;
    lastTestOk?: boolean | null;
    lastTestedAt?: number | null;
  }) => {
    setProvider(params.provider);
    setModel(params.model);
    setCustomBaseUrl(params.customBaseUrl);

    if (params.newPlainKey) {
      const mask = await saveEncryptedApiKey(params.newPlainKey);
      setApiKey(params.newPlainKey);
      setKeyMask(mask);
    }

    const nextTestOk = params.lastTestOk !== undefined ? params.lastTestOk : lastTestOk;
    const nextTestedAt = params.lastTestedAt !== undefined ? params.lastTestedAt : lastTestedAt;
    setLastTestOk(nextTestOk);
    setLastTestedAt(nextTestedAt);

    savePrefs({
      language,
      provider: params.provider,
      model: params.model,
      customBaseUrl: params.customBaseUrl,
      lastTestOk: nextTestOk,
      lastTestedAt: nextTestedAt,
    });
  };

  const handleRemoveApiKey = () => {
    clearEncryptedApiKey();
    setApiKey('');
    setKeyMask(null);
    setLastTestOk(null);
    setLastTestedAt(null);
    savePrefs({ ...loadPrefs(), lastTestOk: null, lastTestedAt: null });
  };

  const handleOpenSettings = (tab: SettingsTab = 'api') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleNewChat = () => {
    if (streaming) {
      abortRef.current?.abort();
      setStreaming(false);
    }
    setActiveChatId(null);
    const savedNew = draftsMap['__new__'];
    setInput(savedNew?.text || '');
    setPendingAttachment(savedNew?.attachment || null);
  };

  const handleDeleteChat = (id: string) => {
    const next = sessions.filter((s) => s.id !== id);
    persistSessions(next);
    setDraftsMap(saveDraftEntry({ key: id, text: '', updatedAt: Date.now() }));
    const nextQueue = queuedMessages.filter((q) => q.chatId !== id);
    setQueuedMessages(nextQueue);
    saveQueuedMessages(nextQueue);
    if (activeChatId === id) setActiveChatId(null);
  };

  const handleClearHistory = () => {
    persistSessions([]);
    setQueuedMessages([]);
    saveQueuedMessages([]);
    setActiveChatId(null);
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const stopLiveTalk = useCallback(() => {
    liveTalkActiveRef.current = false;
    liveTalkMutedRef.current = false;
    setLiveTalkMuted(false);
    if (liveTalkEchoTimerRef.current !== null) {
      window.clearTimeout(liveTalkEchoTimerRef.current);
      liveTalkEchoTimerRef.current = null;
    }
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort errors on WebView
    }
    recognitionRef.current = null;
    stopSpeaking();
    setSpeakingMsgId(null);
    setLiveTalkTranscript('');
    setLiveTalkLastReply('');
    setLiveTalkError(null);
    setLiveTalkStatus('idle');
    setLiveTalkOpen(false);
  }, []);

  // Force-close Live Mode Overlay immediately when daily voice quota is exhausted
  useEffect(() => {
    if (liveTalkOpen && isVoiceQuotaExhausted) {
      stopLiveTalk();
      showNotice(`${t.voiceLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
    }
  }, [
    liveTalkOpen,
    isVoiceQuotaExhausted,
    stopLiveTalk,
    showNotice,
    t.voiceLimitTitle,
    t.resetsIn,
    resetCountdown,
  ]);

  // Track active Live Talk duration seconds against daily voice limit
  useEffect(() => {
    if (!liveTalkOpen) return;
    if (liveTalkMuted && liveTalkStatus !== 'speaking' && liveTalkStatus !== 'thinking') return;
    if (liveTalkStatus === 'error' || liveTalkStatus === 'idle') return;
    const tick = window.setInterval(() => {
      setVoiceQuota(addVoiceSeconds(1));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [liveTalkOpen, liveTalkMuted, liveTalkStatus]);

  const sendMessage = async (
    rawText: string,
    retryTargetChatId?: string,
    explicitAttachment?: ChatAttachment | null,
    appendUserMessage = true,
  ): Promise<string | null> => {
    const activeAtt = explicitAttachment !== undefined ? explicitAttachment : pendingAttachment;
    const text = rawText.trim() || (activeAtt ? activeAtt.name : '');
    if (!text || streaming) return null;

    if (activeAtt && loadMediaQuota().used >= dailyMediaLimit) {
      setMediaQuota(loadMediaQuota());
      setPendingAttachment(null);
      showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3400);
      return null;
    }

    // Check maintenance mode
    if (systemConfig.maintenanceMode) {
      const targetId = retryTargetChatId || activeChatId || `chat-${Date.now()}`;
      const existing = sessions.find((s) => s.id === targetId);
      const errMsg: ChatMessage = {
        id: `msg-${Date.now()}-m`,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        error: {
          code: 'MAINTENANCE',
          message: t.maintenanceError,
        },
      };
      const updatedSession: ChatSession = existing
        ? { ...existing, messages: [...existing.messages, errMsg], updatedAt: Date.now() }
        : {
            id: targetId,
            title: text.slice(0, 48),
            messages: [
              { id: `msg-${Date.now()}-u`, role: 'user', content: text, createdAt: Date.now() },
              errMsg,
            ],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
      persistSessions([updatedSession, ...sessions.filter((s) => s.id !== targetId)]);
      setActiveChatId(targetId);
      return null;
    }

    // Check daily limit
    if (!isUnlimited) {
      const currentQuota = loadDailyQuota();
      if (currentQuota.used >= dailyLimit) {
        setQuota(currentQuota);
        const countdown = formatCountdown(getMsUntilMidnight());
        const targetId = retryTargetChatId || activeChatId || `chat-${Date.now()}`;
        const existing = sessions.find((s) => s.id === targetId);
        const errMsg: ChatMessage = {
          id: `msg-${Date.now()}-lim`,
          role: 'assistant',
          content: '',
          createdAt: Date.now(),
          error: {
            code: 'DAILY_LIMIT',
            message: `${t.dailyLimitTitle} (${dailyLimit}/${dailyLimit}) · ${countdown}. ${t.dailyLimitDesc}`,
          },
        };
        const updatedSession: ChatSession = existing
          ? { ...existing, messages: [...existing.messages, errMsg], updatedAt: Date.now() }
          : {
              id: targetId,
              title: text.slice(0, 48),
              messages: [
                { id: `msg-${Date.now()}-u`, role: 'user', content: text, createdAt: Date.now() },
                errMsg,
              ],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
        persistSessions([updatedSession, ...sessions.filter((s) => s.id !== targetId)]);
        setActiveChatId(targetId);
        recordErrorMetric('DAILY_LIMIT');
        setMetrics(loadLocalMetrics());
        return null;
      }

      // Enforce 10-second cooldown between messages
      const remCooldown = Math.ceil((lastSentAt + COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
      if (remCooldown > 0) {
        setCooldownSec(remCooldown);
        return null;
      }
    }

    // Queue message locally if currently offline instead of failing with a raw browser error
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const queueChatKey = retryTargetChatId || activeChatId || '__new__';
      const queuedItem: QueuedMessage = {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        chatId: queueChatKey,
        text: rawText.trim() || (activeAtt ? activeAtt.name : ''),
        attachment: activeAtt || undefined,
        createdAt: Date.now(),
        status: 'queued',
      };
      const nextQueue = [...queuedMessages, queuedItem];
      setQueuedMessages(nextQueue);
      saveQueuedMessages(nextQueue);
      setInput('');
      if (activeAtt) setPendingAttachment(null);
      setDraftsMap(
        saveDraftEntry({
          key: activeChatId || '__new__',
          text: '',
          updatedAt: Date.now(),
        }),
      );
      showNotice(t.queuedOfflineNotice, 3400);
      return null;
    }

    // Central server Gemini key handles requests automatically if no custom provider key is configured
    const effectiveProvider: ProviderId =
      provider !== 'gemini' && !apiKey.trim() ? 'gemini' : provider;
    const effectiveModel =
      effectiveProvider !== provider ? 'gemini-3.5-flash-lite' : model;

    setInput('');
    if (activeAtt) setPendingAttachment(null);
    setDraftsMap(
      saveDraftEntry({
        key: activeChatId || '__new__',
        text: '',
        updatedAt: Date.now(),
      }),
    );
    const targetId = retryTargetChatId || activeChatId || `chat-${Date.now()}`;
    const existing = sessions.find((s) => s.id === targetId);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: rawText.trim(),
      createdAt: Date.now(),
      attachment: activeAtt || undefined,
    };
    const assistantMsgId = `msg-${Date.now() + 1}-a`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: Date.now() + 1,
      model: effectiveModel,
      provider: effectiveProvider,
    };

    const historyForRequest =
      !appendUserMessage && existing
        ? existing.messages.filter((m) => !m.error)
        : existing
          ? [...existing.messages, userMsg]
          : [userMsg];

    const workingMessages = [...historyForRequest, assistantPlaceholder];
    const workingSession: ChatSession = {
      id: targetId,
      title: existing?.title || text.slice(0, 48),
      messages: workingMessages,
      createdAt: existing?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    persistSessions([workingSession, ...sessions.filter((s) => s.id !== targetId)]);
    setActiveChatId(targetId);

    // Consume chat quota, media quota (only if sending an attachment), & start cooldown
    if (!isUnlimited) {
      const nextQuota = incrementDailyQuota();
      setQuota(nextQuota);
      const now = Date.now();
      saveLastMessageSentAt(now);
      setLastSentAt(now);
      setCooldownSec(COOLDOWN_SECONDS);
    }
    const spentMedia = Boolean(activeAtt);
    if (spentMedia) {
      setMediaQuota(incrementMediaQuota());
    }
    fetch('/api/public/ping-usage', { method: 'POST' }).catch(() => undefined);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    let streamedText = '';
    try {
      const systemInstruction = buildNovaSystemInstruction(
        systemConfig.developerName,
        systemConfig.systemPromptOverride,
      );

      const { fullText, latencyMs } = await streamChatCompletion({
        provider: effectiveProvider,
        apiKey,
        model: effectiveModel,
        customBaseUrl,
        messages: historyForRequest,
        systemInstruction,
        signal: controller.signal,
        onToken: (delta) => {
          streamedText += delta;
          setSessions((prev) =>
            prev.map((s) => {
              if (s.id !== targetId) return s;
              return {
                ...s,
                updatedAt: Date.now(),
                messages: s.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: streamedText } : m,
                ),
              };
            }),
          );
        },
      });

      const finalContent = fullText || streamedText;
      setSessions((prev) => {
        const next = prev.map((s) => {
          if (s.id !== targetId) return s;
          return {
            ...s,
            updatedAt: Date.now(),
            messages: s.messages.map((m) =>
              m.id === assistantMsgId ? { ...m, content: finalContent, latencyMs } : m,
            ),
          };
        });
        saveChatSessions(next);
        return next;
      });

      recordMessageMetric(effectiveProvider, latencyMs);
      setMetrics(loadLocalMetrics());
      return finalContent;
    } catch (err) {
      const code = err instanceof NovaApiError ? err.code : 'MODEL_ERROR';
      let errMessage = err instanceof Error ? err.message : 'Something went wrong.';
      if (!streamedText && !isUnlimited) {
        setQuota(refundDailyQuota());
      }
      if (!streamedText && spentMedia) {
        setMediaQuota(refundMediaQuota());
      }
      if (code === 'INVALID_KEY' || code === 'NO_KEY') {
        errMessage = t.invalidKeyError;
      } else if (code === 'RATE_LIMIT') {
        errMessage = t.rateLimitError;
      }
      recordErrorMetric(code);
      setMetrics(loadLocalMetrics());

      setSessions((prev) => {
        const next = prev.map((s) => {
          if (s.id !== targetId) return s;
          return {
            ...s,
            updatedAt: Date.now(),
            messages: s.messages.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: streamedText,
                    error: { code, message: errMessage },
                  }
                : m,
            ),
          };
        });
        saveChatSessions(next);
        return next;
      });
      return null;
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const startLiveTalkTurn = () => {
    // Re-check daily voice & chat quotas before listening
    const currentVoice = loadVoiceQuota();
    if (currentVoice.turnsUsed >= dailyVoiceLimit || currentVoice.secondsUsed >= dailyVoiceSecondsLimit) {
      setVoiceQuota(currentVoice);
      stopLiveTalk();
      showNotice(`${t.voiceLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
      return;
    }
    const currentChat = loadDailyQuota();
    if (currentChat.used >= dailyLimit) {
      setQuota(currentChat);
      stopLiveTalk();
      showNotice(`${t.dailyLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setLiveTalkOpen(true);
      setLiveTalkStatus('error');
      setLiveTalkError(t.micUnsupported);
      liveTalkActiveRef.current = false;
      return;
    }

    if (liveTalkEchoTimerRef.current !== null) {
      window.clearTimeout(liveTalkEchoTimerRef.current);
      liveTalkEchoTimerRef.current = null;
    }

    stopSpeaking();
    setSpeakingMsgId(null);
    setLiveTalkOpen(true);
    setLiveTalkError(null);
    setLiveTalkTranscript('');
    liveTalkActiveRef.current = true;

    if (liveTalkMutedRef.current) {
      setLiveTalkStatus('muted');
      return;
    }

    setLiveTalkStatus('listening');

    try {
      const rec = new Ctor();
      recognitionRef.current = rec;
      const lastChatSample =
        input.trim() ||
        activeSession?.messages?.[activeSession.messages.length - 1]?.content ||
        '';
      const browserLang =
        typeof navigator !== 'undefined' && navigator.language.startsWith('ar')
          ? 'ar'
          : language;
      const overrideSpeech = liveTalkSpeechLangRef.current;
      rec.lang =
        overrideSpeech !== 'auto'
          ? overrideSpeech
          : detectSpeechLang(lastChatSample, browserLang);
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let finalCaptured = '';
      let latestTranscript = '';

      rec.onresult = (event) => {
        if (!liveTalkActiveRef.current || liveTalkMutedRef.current) return;
        const finalParts: string[] = [];
        const interimParts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = (item?.[0]?.transcript || '').trim();
          if (!text) continue;
          if (item?.isFinal) finalParts.push(text);
          else interimParts.push(text);
        }
        const joinedFinals = finalParts.join(' ').trim();
        const combined = [...finalParts, ...interimParts].join(' ').trim();
        if (joinedFinals) finalCaptured = joinedFinals;
        if (combined) latestTranscript = combined;
        setLiveTalkTranscript(combined);
      };

      rec.onerror = (event) => {
        if (!liveTalkActiveRef.current) return;
        const errCode = (event?.error || '').toLowerCase();
        if (errCode === 'aborted') return;
        liveTalkActiveRef.current = false;
        setLiveTalkStatus('error');
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setLiveTalkError(t.micDenied);
        } else {
          setLiveTalkError(t.micError);
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (!liveTalkActiveRef.current || liveTalkMutedRef.current) return;
        const spoken = (finalCaptured || latestTranscript).trim();
        if (!spoken) {
          // Stop cleanly on empty capture to avoid infinite loops
          setLiveTalkStatus('error');
          setLiveTalkError(t.micError);
          return;
        }

        // Consume one daily voice turn and send hands-free to Gemini
        const nextVoice = incrementVoiceTurns();
        setVoiceQuota(nextVoice);
        setLiveTalkTranscript(spoken);
        setLiveTalkStatus('thinking');

        void sendMessage(spoken).then((replyText) => {
          if (!liveTalkActiveRef.current) return;
          if (!replyText) {
            setLiveTalkStatus('error');
            setLiveTalkError(
              !navigator.onLine
                ? t.offlineNotice
                : cooldownSec > 0
                  ? t.cooldownNotice.replace('{s}', String(cooldownSec))
                  : t.dailyLimitTitle,
            );
            return;
          }
          setLiveTalkLastReply(replyText);

          // Check if quota hit zero during this turn
          const postVoice = loadVoiceQuota();
          const postChat = loadDailyQuota();
          const exhaustedAfter =
            postVoice.turnsUsed >= dailyVoiceLimit ||
            postVoice.secondsUsed >= dailyVoiceSecondsLimit ||
            postChat.used >= dailyLimit;

          if (!isTtsSupported()) {
            showNotice(t.ttsUnsupported);
            if (exhaustedAfter) {
              stopLiveTalk();
            } else {
              liveTalkEchoTimerRef.current = window.setTimeout(() => {
                if (liveTalkActiveRef.current && !liveTalkMutedRef.current) startLiveTalkTurn();
              }, 650);
            }
            return;
          }

          setLiveTalkStatus('speaking');
          speakText(replyText, {
            lang: language,
            onEnd: () => {
              if (!liveTalkActiveRef.current) return;
              if (exhaustedAfter) {
                stopLiveTalk();
                showNotice(`${t.voiceLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
                return;
              }
              // Echo-prevention delay after TTS finishes before reopening mic
              liveTalkEchoTimerRef.current = window.setTimeout(() => {
                if (liveTalkActiveRef.current && !liveTalkMutedRef.current) {
                  startLiveTalkTurn();
                } else if (liveTalkActiveRef.current) {
                  setLiveTalkStatus('muted');
                }
              }, 650);
            },
            onError: () => {
              if (!liveTalkActiveRef.current) return;
              if (exhaustedAfter) stopLiveTalk();
              else setLiveTalkStatus('error');
            },
          });
        });
      };

      rec.start();
    } catch {
      liveTalkActiveRef.current = false;
      setLiveTalkStatus('error');
      setLiveTalkError(t.micDenied);
    }
  };

  const handleToggleLiveTalkMute = () => {
    const nextMuted = !liveTalkMutedRef.current;
    liveTalkMutedRef.current = nextMuted;
    setLiveTalkMuted(nextMuted);
    if (nextMuted) {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
      if (liveTalkStatus === 'listening') setLiveTalkStatus('muted');
    } else if (liveTalkOpen && (liveTalkStatus === 'muted' || liveTalkStatus === 'idle')) {
      startLiveTalkTurn();
    }
  };

  const handleToggleLiveTalk = () => {
    if (liveTalkOpen && liveTalkActiveRef.current) {
      stopLiveTalk();
      return;
    }
    if (isVoiceQuotaExhausted) {
      showNotice(`${t.voiceLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
      return;
    }
    if (isChatQuotaExhausted) {
      showNotice(`${t.dailyLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3600);
      return;
    }
    liveTalkMutedRef.current = false;
    setLiveTalkMuted(false);
    setLiveTalkLastReply('');
    startLiveTalkTurn();
  };

  const handleSendOptionalImage = (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || !imageGenEnabled) return;
    if (remainingImages <= 0) {
      showNotice(`${t.freeImageLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3400);
      return;
    }
    setInput('');
    const targetId = activeChatId || `chat-${Date.now()}`;
    const existing = sessions.find((s) => s.id === targetId);
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: prompt,
      createdAt: Date.now(),
    };
    const imgUrl = buildPollinationsImageUrl(prompt);
    const assistantMsg: ChatMessage = {
      id: `msg-${Date.now() + 1}-img`,
      role: 'assistant',
      content: '',
      createdAt: Date.now() + 1,
      imageUrl: imgUrl,
      imagePrompt: prompt,
      imageStatus: 'loading',
      imageCounted: false,
    };
    const updatedSession: ChatSession = {
      id: targetId,
      title: existing?.title || prompt.slice(0, 48),
      messages: existing ? [...existing.messages, userMsg, assistantMsg] : [userMsg, assistantMsg],
      createdAt: existing?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    persistSessions([updatedSession, ...sessions.filter((s) => s.id !== targetId)]);
    setActiveChatId(targetId);
  };

  const handleOptionalImageLoadedOnce = (sessionId: string, msgId: string, finalUrl: string) => {
    // Decrement daily image counter STRICTLY after the image actually finishes loading!
    setImageQuota(incrementFreeImageQuota());
    setSessions((prev) => {
      const next = prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          messages: s.messages.map((m) =>
            m.id === msgId
              ? { ...m, imageUrl: finalUrl, imageStatus: 'loaded' as const, imageCounted: true }
              : m,
          ),
        };
      });
      saveChatSessions(next);
      return next;
    });
  };

  const getDisplayedContent = (msg: ChatMessage) =>
    msg.viewMode === 'positive' && msg.positiveContent ? msg.positiveContent : msg.content;

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(getDisplayedContent(msg));
      setCopiedMsgId(msg.id);
      window.setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      showNotice('Copy failed on this device.');
    }
  };

  const handleToggleListen = (msg: ChatMessage) => {
    if (!isTtsSupported()) {
      showNotice(t.ttsUnsupported);
      return;
    }
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    const text = getDisplayedContent(msg);
    if (!text.trim()) return;
    setSpeakingMsgId(msg.id);
    const ok = speakText(text, {
      lang: language,
      onEnd: () => setSpeakingMsgId((cur) => (cur === msg.id ? null : cur)),
      onError: () => {
        setSpeakingMsgId((cur) => (cur === msg.id ? null : cur));
        showNotice(t.ttsUnsupported);
      },
    });
    if (!ok) {
      setSpeakingMsgId(null);
      showNotice(t.ttsUnsupported);
    }
  };

  const handleToggleMessageVersion = (sessionId: string, msgId: string, mode: 'original' | 'positive') => {
    setSessions((prev) => {
      const next = prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          messages: s.messages.map((m) => (m.id === msgId ? { ...m, viewMode: mode } : m)),
        };
      });
      saveChatSessions(next);
      return next;
    });
  };

  const handlePositiveRewrite = async (sessionId: string, msg: ChatMessage) => {
    if (rewritingMsgId || !msg.content.trim()) return;

    // Already generated? Switch view instantaneously without spending quota
    if (msg.positiveContent) {
      handleToggleMessageVersion(
        sessionId,
        msg.id,
        msg.viewMode === 'positive' ? 'original' : 'positive',
      );
      return;
    }

    // Check daily 20-message limit
    const currentQuota = loadDailyQuota();
    if (currentQuota.used >= dailyLimit) {
      setQuota(currentQuota);
      showNotice(`${t.dailyLimitTitle} · ${formatCountdown(getMsUntilMidnight())}`, 3200);
      return;
    }

    setRewritingMsgId(msg.id);
    setQuota(incrementDailyQuota());
    try {
      const rewritten = await rewriteMessagePositive({
        provider,
        apiKey,
        model,
        customBaseUrl,
        text: msg.content,
      });

      setSessions((prev) => {
        const next = prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            updatedAt: Date.now(),
            messages: s.messages.map((m) =>
              m.id === msg.id
                ? { ...m, positiveContent: rewritten, viewMode: 'positive' as const }
                : m,
            ),
          };
        });
        saveChatSessions(next);
        return next;
      });
      recordMessageMetric(provider);
      setMetrics(loadLocalMetrics());
    } catch (err) {
      setQuota(refundDailyQuota());
      const message =
        err instanceof NovaApiError && (err.code === 'INVALID_KEY' || err.code === 'NO_KEY')
          ? t.invalidKeyError
          : err instanceof NovaApiError && err.code === 'RATE_LIMIT'
            ? t.rateLimitError
            : err instanceof Error
              ? err.message
              : 'تعذرت إعادة صياغة الرسالة.';
      showNotice(message, 3200);
    } finally {
      setRewritingMsgId(null);
    }
  };

  const handleFooterSecretTap = () => {
    const now = Date.now();
    const state = footerTapRef.current;
    if (now - state.lastTap > 1400) {
      state.count = 1;
    } else {
      state.count += 1;
    }
    state.lastTap = now;
    if (state.count >= 5) {
      state.count = 0;
      setDevRoomOpen(true);
    }
  };

  const handleContinueAsGuest = () => {
    const guest: UserSession = {
      mode: 'guest',
      id: 'guest-local',
      name: 'Guest',
      provider: 'guest',
    };
    setUserSession(guest);
    saveStoredUserSession(guest);
    setWelcomeSeen(true);
    setShowWelcome(false);
    setCinematicIntroSession(guest);
  };

  const handleGoogleSignInSuccess = (session: UserSession) => {
    setUserSession(session);
    saveStoredUserSession(session);
    setWelcomeSeen(true);
    setShowWelcome(false);
    setCinematicIntroSession(session);
  };

  const handleSignOut = async () => {
    if (userSession?.mode === 'oauth') {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(
        () => undefined,
      );
    }
    const guest: UserSession = {
      mode: 'guest',
      id: 'guest-local',
      name: 'Guest',
      provider: 'guest',
    };
    setUserSession(guest);
    saveStoredUserSession(guest);
  };

  // Queue helpers: retry / edit / delete / auto-flush on reconnect
  const handleRemoveQueued = (id: string) => {
    const next = queuedMessages.filter((q) => q.id !== id);
    setQueuedMessages(next);
    saveQueuedMessages(next);
  };

  const handleEditQueued = (item: QueuedMessage) => {
    handleRemoveQueued(item.id);
    setInput(item.text);
    if (item.attachment) setPendingAttachment(item.attachment);
    textareaRef.current?.focus();
  };

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const sendQueuedItem = useCallback(async (item: QueuedMessage): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    setQueuedMessages((prev) => {
      const next = prev.map((q) => (q.id === item.id ? { ...q, status: 'sending' as const } : q));
      saveQueuedMessages(next);
      return next;
    });
    const targetChatId = item.chatId === '__new__' ? undefined : item.chatId;
    const reply = await sendMessageRef.current(
      item.text,
      targetChatId,
      item.attachment ?? null,
      true,
    );
    if (reply !== null) {
      setQueuedMessages((prev) => {
        const next = prev.filter((q) => q.id !== item.id);
        saveQueuedMessages(next);
        return next;
      });
      return true;
    }
    setQueuedMessages((prev) => {
      const next = prev.map((q) =>
        q.id === item.id
          ? { ...q, status: 'failed' as const, errorMessage: t.offlineNotice }
          : q,
      );
      saveQueuedMessages(next);
      return next;
    });
    return false;
  }, [t.offlineNotice]);

  const flushQueuedMessages = useCallback(async () => {
    if (flushingQueueRef.current || !isOnline || streaming) return;
    const pending = queuedMessages.filter((q) => q.status === 'queued' || q.status === 'failed');
    if (pending.length === 0) return;

    flushingQueueRef.current = true;
    try {
      for (const item of pending) {
        if (!navigator.onLine) break;
        const ok = await sendQueuedItem(item);
        if (!ok) break;
      }
    } finally {
      flushingQueueRef.current = false;
    }
  }, [isOnline, streaming, queuedMessages, sendQueuedItem]);

  useEffect(() => {
    if (isOnline && !streaming && queuedMessages.some((q) => q.status === 'queued')) {
      void flushQueuedMessages();
    }
  }, [isOnline, streaming, queuedMessages, flushQueuedMessages]);

  // Clean Android / PWA hardware back-navigation handling (popstate)
  const backStateRef = useRef({
    exportModalOpen,
    cameraModalOpen,
    liveTalkOpen,
    devRoomOpen,
    settingsOpen,
    sidebarOpen,
    activeChatId,
  });
  backStateRef.current = {
    exportModalOpen,
    cameraModalOpen,
    liveTalkOpen,
    devRoomOpen,
    settingsOpen,
    sidebarOpen,
    activeChatId,
  };

  const hasOpenLayer =
    exportModalOpen ||
    cameraModalOpen ||
    liveTalkOpen ||
    devRoomOpen ||
    settingsOpen ||
    sidebarOpen ||
    activeChatId !== null;
  const pushedLayerRef = useRef(false);

  useEffect(() => {
    if (hasOpenLayer && !pushedLayerRef.current) {
      try {
        window.history.pushState({ novaUiLayer: true }, '');
        pushedLayerRef.current = true;
      } catch {
        // Ignore restricted WebView history errors
      }
    } else if (!hasOpenLayer) {
      pushedLayerRef.current = false;
    }
  }, [hasOpenLayer]);

  useEffect(() => {
    const onPopState = () => {
      const s = backStateRef.current;
      pushedLayerRef.current = false;
      if (s.exportModalOpen) {
        setExportModalOpen(false);
      } else if (s.cameraModalOpen) {
        setCameraModalOpen(false);
      } else if (s.liveTalkOpen) {
        stopLiveTalk();
      } else if (s.devRoomOpen) {
        setDevRoomOpen(false);
      } else if (s.settingsOpen) {
        setSettingsOpen(false);
      } else if (s.sidebarOpen) {
        setSidebarOpen(false);
      } else if (s.activeChatId !== null) {
        setActiveChatId(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stopLiveTalk]);

  const suggestions = [
    { title: t.sug1Title, prompt: t.sug1Prompt },
    { title: t.sug2Title, prompt: t.sug2Prompt },
    { title: t.sug3Title, prompt: t.sug3Prompt },
    { title: t.sug4Title, prompt: t.sug4Prompt },
  ];

  const welcomeTitle =
    language === 'en' ? systemConfig.welcomeHeadline || t.welcomeHeadline : t.welcomeHeadline;
  const welcomeSub =
    language === 'en' ? systemConfig.welcomeSubtitle || t.welcomeSubtitle : t.welcomeSubtitle;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#0B0D10] text-[#E8EAED]">
      {isAppLocked && (
        <BiometricGate t={t} onUnlocked={() => setIsAppLocked(false)} />
      )}

      {showWelcome && !isAppLocked && (
        <WelcomeScreen
          t={t}
          isRtl={isRtl}
          currentLanguage={language}
          onChangeLanguage={handleChangeLanguage}
          onContinueAsGuest={handleContinueAsGuest}
          onGoogleSignInSuccess={handleGoogleSignInSuccess}
        />
      )}

      {cinematicIntroSession && !isAppLocked && (
        <CinematicWelcomeIntro
          userSession={cinematicIntroSession}
          language={language}
          isRtl={isRtl}
          t={t}
          onComplete={() => setCinematicIntroSession(null)}
        />
      )}

      <Sidebar
        t={t}
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        activeView={activeView}
        onSelectView={setActiveView}
        sessions={sessions}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={(id) => setActiveChatId(id)}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => handleOpenSettings('general')}
        onOpenAccount={() => handleOpenSettings('account')}
        userSession={userSession}
        hasApiKey={true}
        draftChatIds={draftChatIds}
        queuedCountByChat={queuedCountByChat}
      />

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean single-row top bar with notch safe-area support */}
        <header className="safe-pt safe-px shrink-0 border-b border-white/[0.06] bg-[#0B0D10]/90 backdrop-blur-sm">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-white/[0.06] hover:text-white lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleOpenSettings('api')}
                className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-[13.5px] font-medium text-[#E8EAED] transition-colors hover:bg-white/[0.05] cursor-pointer whitespace-nowrap"
              >
                <span className="font-display font-semibold whitespace-nowrap truncate">
                  {t.appName}
                </span>
                <span className="hidden text-[#6E7681] sm:inline">·</span>
                <span className="hidden truncate font-mono text-xs text-[#9AA0A6] sm:inline">
                  {model}
                </span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2 text-xs text-[#9AA0A6]">
              <ConnectionBadge
                isOnline={isOnline}
                justReconnected={justReconnected}
                onlineLabel={t.onlineLabel}
                offlineLabel={t.offlineLabel}
                reconnectedLabel={t.reconnectedLabel}
              />
              {activeSession && activeSession.messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  aria-label={t.exportShareTitle}
                  title={t.exportShareTitle}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#C4C9D0] transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="hidden sm:inline tabular-nums whitespace-nowrap">
                {isUnlimited ? t.unlimitedMessages : `${remainingQuota}/${dailyLimit} ${t.leftToday}`}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {(!activeSession || activeSession.messages.length === 0) &&
          queuedMessages.filter((q) => q.chatId === (activeChatId || '__new__')).length === 0 ? (
            /* Welcome Empty State */
            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-12 text-center">
              <NovaEmblem size={56} className="mb-6" />
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white text-balance sm:text-[40px] sm:leading-[1.14]">
                {welcomeTitle}
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#9AA0A6]">
                {welcomeSub}
              </p>

              {/* Quick suggestion cards */}
              <div className="mt-10 grid w-full grid-cols-1 gap-3 text-start sm:grid-cols-2">
                {suggestions.map((sug) => (
                  <button
                    key={sug.title}
                    type="button"
                    disabled={isChatQuotaExhausted}
                    onClick={() => void sendMessage(sug.prompt)}
                    className="group rounded-2xl border border-white/[0.08] bg-[#13161B] p-4 transition-colors hover:border-white/[0.16] hover:bg-[#171B22] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div className="text-[13.5px] font-semibold text-white">
                      {sug.title}
                    </div>
                    <div className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#9AA0A6]">
                      {sug.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Chat Stream */
            <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 py-8 sm:px-6">
              {activeSession?.messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isLastAssistant =
                  !isUser &&
                  activeSession.messages[activeSession.messages.length - 1]?.id === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`animate-nova-fade-up flex gap-3.5 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!isUser && (
                      <div className="mt-1 shrink-0">
                        <NovaEmblem size={28} />
                      </div>
                    )}

                    <div
                      className={`min-w-0 ${
                        isUser
                          ? 'max-w-[82%] rounded-2xl bg-[#1A1F27] px-4 py-3 text-[15px] leading-relaxed text-white whitespace-pre-wrap'
                          : 'flex-1'
                      }`}
                      dir="auto"
                    >
                      {isUser ? (
                        <div className="space-y-2">
                          {msg.attachment && (
                            msg.attachment.dataUrl ? (
                              <img
                                src={msg.attachment.dataUrl}
                                alt={msg.attachment.name}
                                className="max-h-56 w-auto rounded-xl border border-white/[0.1] object-cover"
                              />
                            ) : (
                              <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#13161B] px-3 py-1.5 text-xs text-[#D2D6DC]">
                                <FileText className="h-3.5 w-3.5 text-[#8AB4F8] shrink-0" />
                                <span className="max-w-[200px] truncate">{msg.attachment.name}</span>
                              </div>
                            )
                          )}
                          {msg.content && <div>{msg.content}</div>}
                        </div>
                      ) : (
                        <>
                          {msg.content && msg.positiveContent && (
                            <div className="mb-2 inline-flex rounded-lg border border-white/[0.08] bg-[#13161B] p-0.5 text-[11px]">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleMessageVersion(activeSession.id, msg.id, 'original')
                                }
                                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                                  msg.viewMode !== 'positive'
                                    ? 'bg-white/[0.12] text-white'
                                    : 'text-[#9AA0A6] hover:text-white'
                                }`}
                              >
                                {t.originalVersion}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleMessageVersion(activeSession.id, msg.id, 'positive')
                                }
                                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                                  msg.viewMode === 'positive'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'text-[#9AA0A6] hover:text-white'
                                }`}
                              >
                                {t.positiveVersion}
                              </button>
                            </div>
                          )}

                          {msg.imageUrl && msg.imagePrompt ? (
                            <OptionalImageCard
                              t={t}
                              prompt={msg.imagePrompt}
                              initialUrl={msg.imageUrl}
                              counted={Boolean(msg.imageCounted)}
                              onLoadedOnce={(finalUrl) =>
                                handleOptionalImageLoadedOnce(activeSession.id, msg.id, finalUrl)
                              }
                              onLoadFailed={() => {
                                // Do NOT decrement image counter on error/rate-limit
                              }}
                            />
                          ) : msg.content ? (
                            <MarkdownContent
                              content={getDisplayedContent(msg)}
                              isStreaming={streaming && isLastAssistant}
                              copyLabel={t.copyCode}
                              copiedLabel={t.copied}
                            />
                          ) : streaming && isLastAssistant ? (
                            <div className="flex items-center gap-1 py-2 text-sm text-[#9AA0A6]">
                              <span>{t.thinking}</span>
                              <span className="streaming-cursor" aria-hidden="true" />
                            </div>
                          ) : null}

                          {msg.error && (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                                <span className="leading-relaxed">{msg.error.message}</span>
                              </div>
                              {(msg.error.code === 'NETWORK' || msg.error.code === 'MODEL_ERROR') &&
                                !isChatQuotaExhausted && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const idx = activeSession.messages.findIndex(
                                        (m) => m.id === msg.id,
                                      );
                                      const prevUser = [...activeSession.messages]
                                        .slice(0, idx)
                                        .reverse()
                                        .find((m) => m.role === 'user');
                                      if (prevUser) {
                                        void sendMessage(
                                          prevUser.content,
                                          activeSession.id,
                                          prevUser.attachment || null,
                                          false,
                                        );
                                      }
                                    }}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B0D10] hover:bg-amber-300 cursor-pointer"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                    <span>{t.retryNow}</span>
                                  </button>
                                )}
                            </div>
                          )}

                          {/* Sleek Action Bar under every assistant message */}
                          {!streaming && (msg.content || msg.error) && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#8E96A0]">
                              {msg.content && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyMessage(msg)}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer whitespace-nowrap"
                                  >
                                    {copiedMsgId === msg.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                    <span>{copiedMsgId === msg.id ? t.copied : t.copyCode}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await shareOrCopyText({
                                        title: `${activeSession.title} — Nova Chat`,
                                        text: getDisplayedContent(msg),
                                      });
                                      if (res === 'shared') showNotice(t.sharedNotice);
                                      else if (res === 'copied') showNotice(t.copied);
                                      else if (res === 'failed') showNotice(t.shareFailedNotice);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer whitespace-nowrap"
                                  >
                                    <Share2 className="h-3.5 w-3.5" />
                                    <span>{t.shareMessage}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleListen(msg)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                                      speakingMsgId === msg.id
                                        ? 'bg-[#8AB4F8]/15 text-[#8AB4F8]'
                                        : 'hover:bg-white/[0.06] hover:text-white'
                                    }`}
                                  >
                                    {speakingMsgId === msg.id ? (
                                      <Square className="h-3 w-3 fill-current" />
                                    ) : (
                                      <Volume2 className="h-3.5 w-3.5" />
                                    )}
                                    <span>{speakingMsgId === msg.id ? t.stopSpeaking : t.listen}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => void handlePositiveRewrite(activeSession.id, msg)}
                                    disabled={
                                      rewritingMsgId === msg.id ||
                                      (!msg.positiveContent && isChatQuotaExhausted)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                                      msg.positiveContent && msg.viewMode === 'positive'
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : 'hover:bg-white/[0.06] hover:text-white'
                                    }`}
                                  >
                                    {rewritingMsgId === msg.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Sparkles className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                      {rewritingMsgId === msg.id
                                        ? t.rewriting
                                        : t.positiveRewrite}
                                    </span>
                                  </button>
                                </>
                              )}

                              {isLastAssistant && !msg.imageUrl && (
                                <button
                                  type="button"
                                  disabled={isChatQuotaExhausted}
                                  onClick={() => {
                                    const lastUser = [...activeSession.messages]
                                      .reverse()
                                      .find((m) => m.role === 'user');
                                    if (lastUser) {
                                      void sendMessage(
                                        lastUser.content,
                                        activeSession.id,
                                        lastUser.attachment || null,
                                        false,
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>{t.regenerate}</span>
                                </button>
                              )}

                              {msg.latencyMs && (
                                <span className="ms-1 font-mono text-[11px] text-[#6E7681] tabular-nums">
                                  {(msg.latencyMs / 1000).toFixed(1)}s
                                </span>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Offline Queued / Retryable Messages for current chat */}
              {queuedMessages
                .filter((q) => q.chatId === (activeChatId || '__new__'))
                .map((q) => (
                  <div key={q.id} className="flex justify-end">
                    <div
                      className="max-w-[85%] rounded-2xl border border-amber-500/30 bg-[#1A1F27]/80 px-4 py-3 text-[14.5px] text-white"
                      dir="auto"
                    >
                      {q.attachment && (
                        <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0B0D10]/70 px-2.5 py-1 text-xs text-[#C4C9D0]">
                          <FileText className="h-3.5 w-3.5 text-[#8AB4F8]" />
                          <span className="max-w-[180px] truncate">{q.attachment.name}</span>
                        </div>
                      )}
                      <div className="whitespace-pre-wrap">{q.text}</div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Clock className="h-3 w-3" />
                          <span>{t.queuedBadge}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!isOnline || q.status === 'sending'}
                            onClick={() => void sendQueuedItem(q)}
                            className="inline-flex items-center gap-1 rounded-md bg-white/[0.1] px-2 py-1 text-white hover:bg-white/[0.18] disabled:opacity-40 cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${q.status === 'sending' ? 'animate-spin' : ''}`}
                            />
                            <span>{t.retryNow}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditQueued(q)}
                            className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 text-[#C4C9D0] hover:bg-white/[0.14] hover:text-white cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>{t.editDraft}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveQueued(q.id)}
                            aria-label={t.cancelQueued}
                            className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 text-[#9AA0A6] hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

              <div ref={scrollEndRef} className="h-2" />
            </div>
          )}
        </main>

        {/* Bottom Composer & Footer (with safe-area bottom inset for notched phones / WebViews) */}
        <div className="safe-pb safe-px shrink-0 bg-[#0B0D10]">
          <div className="px-4 pt-2 pb-3 sm:px-6">
            <div className="mx-auto max-w-3xl">
              {/* Offline & Queued connectivity banner */}
              <OfflineIndicator
                isOnline={isOnline}
                justReconnected={justReconnected}
                message={t.offlineNotice}
                reconnectedMessage={t.reconnectedMessage}
                queuedCount={queuedMessages.length}
                queuedLabel={t.queuedLabel}
                onFlushQueue={() => void flushQueuedMessages()}
                sendNowLabel={t.sendNow}
              />

            {/* Gentle transient notice (TTS unsupported / copy / quota / rewrite error) */}
            {notice && (
              <div className="mb-2.5 rounded-xl border border-white/[0.1] bg-[#171B22] px-4 py-2 text-xs text-[#E8EAED]">
                {notice}
              </div>
            )}

            {/* Full-screen Live Mode Overlay */}
            {liveTalkOpen && (
              <LiveTalkPanel
                t={t}
                status={liveTalkStatus}
                muted={liveTalkMuted}
                transcript={liveTalkTranscript}
                lastReply={liveTalkLastReply}
                errorMessage={liveTalkError}
                remainingTurns={remainingVoiceTurns}
                maxTurns={dailyVoiceLimit}
                remainingSeconds={remainingVoiceSeconds}
                resetCountdown={resetCountdown}
                speechLang={liveTalkSpeechLang}
                onChangeSpeechLang={(nextLang) => {
                  liveTalkSpeechLangRef.current = nextLang;
                  setLiveTalkSpeechLang(nextLang);
                  if (liveTalkStatus === 'listening') {
                    try {
                      recognitionRef.current?.abort();
                    } catch {
                      // Ignore abort errors
                    }
                    recognitionRef.current = null;
                    startLiveTalkTurn();
                  }
                }}
                onToggleMute={handleToggleLiveTalkMute}
                onStop={stopLiveTalk}
                onListenAgain={() => {
                  liveTalkMutedRef.current = false;
                  setLiveTalkMuted(false);
                  startLiveTalkTurn();
                }}
              />
            )}

            {/* Daily Chat Limit warning (auto-unlocks at midnight) */}
            {isChatQuotaExhausted && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-amber-100">{t.dailyLimitTitle}</div>
                  <div className="mt-0.5 text-[11.5px] leading-relaxed text-amber-200/85">
                    {t.dailyLimitDesc}
                  </div>
                </div>
                <span className="shrink-0 font-mono tabular-nums text-amber-100/90">
                  {t.resetsIn} {resetCountdown}
                </span>
              </div>
            )}

            {/* Daily Voice Limit warning (only shown when chat quota still remains) */}
            {!isChatQuotaExhausted && isVoiceQuotaExhausted && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#13161B] px-4 py-2 text-xs text-[#C4C9D0]">
                <span className="truncate">{t.voiceLimitTitle}</span>
                <span className="shrink-0 font-mono tabular-nums text-[#9AA0A6]">
                  {t.resetsIn} {resetCountdown}
                </span>
              </div>
            )}

            {/* Daily Media Limit warning (does NOT block normal text chat) */}
            {!isChatQuotaExhausted && isMediaQuotaExhausted && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#13161B] px-4 py-2 text-xs text-[#C4C9D0]">
                <span className="truncate">{t.mediaLimitTitle}</span>
                <span className="shrink-0 font-mono tabular-nums text-[#9AA0A6]">
                  {t.resetsIn} {resetCountdown}
                </span>
              </div>
            )}

            {/* 10-second cooldown indicator */}
            {!isChatQuotaExhausted && cooldownSec > 0 && !liveTalkOpen && !imageMode && (
              <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#13161B] px-4 py-2 text-xs text-[#C4C9D0]">
                <span>{t.cooldownNotice.replace('{s}', String(cooldownSec))}</span>
              </div>
            )}

            {/* Hidden file/gallery inputs (no permission requested on app load) */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (isMediaQuotaExhausted) {
                  showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result !== 'string') {
                    showNotice(t.mediaReadError);
                    return;
                  }
                  setPendingAttachment({
                    id: `img-${Date.now()}`,
                    kind: 'image',
                    name: file.name,
                    mimeType: file.type || 'image/jpeg',
                    sizeBytes: file.size,
                    dataUrl: reader.result,
                  });
                };
                reader.onerror = () => showNotice(t.mediaReadError);
                reader.readAsDataURL(file);
              }}
            />
            <input
              ref={fileUploadInputRef}
              type="file"
              accept=".txt,.md,.json,.csv,.js,.ts,.tsx,.jsx,.py,.html,.css,.xml,.log,.pdf,.doc,.docx,text/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (isMediaQuotaExhausted) {
                  showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
                  return;
                }
                const isTextLike =
                  file.type.startsWith('text/') ||
                  /\.(txt|md|json|csv|js|ts|tsx|jsx|py|html|css|xml|log)$/i.test(file.name);
                if (isTextLike) {
                  const reader = new FileReader();
                  reader.onload = () => {
                    const txt = typeof reader.result === 'string' ? reader.result.slice(0, 12000) : '';
                    setPendingAttachment({
                      id: `file-${Date.now()}`,
                      kind: 'file',
                      name: file.name,
                      mimeType: file.type || 'text/plain',
                      sizeBytes: file.size,
                      textPreview: txt,
                    });
                  };
                  reader.onerror = () => showNotice(t.mediaReadError);
                  reader.readAsText(file);
                } else {
                  setPendingAttachment({
                    id: `file-${Date.now()}`,
                    kind: 'file',
                    name: file.name,
                    mimeType: file.type || 'application/octet-stream',
                    sizeBytes: file.size,
                  });
                }
              }}
            />

            {/* Composer box */}
            <div className="rounded-2xl border border-white/[0.1] bg-[#13161B] p-3 focus-within:border-white/[0.2] transition-colors">
              {/* Pending Attachment Preview Chip */}
              {pendingAttachment && (
                <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-white/[0.1] bg-[#0B0D10]/70 px-3 py-2 text-xs text-[#E8EAED]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {pendingAttachment.dataUrl ? (
                      <img
                        src={pendingAttachment.dataUrl}
                        alt={pendingAttachment.name}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/10"
                      />
                    ) : (
                      <FileText className="h-4 w-4 shrink-0 text-[#8AB4F8]" />
                    )}
                    <span className="truncate font-medium">{pendingAttachment.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    aria-label={t.removeAttachment}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#9AA0A6] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (imageMode && imageGenEnabled) {
                      handleSendOptionalImage(input);
                    } else if (!isChatQuotaExhausted && cooldownSec === 0) {
                      void sendMessage(input);
                    }
                  }
                }}
                placeholder={
                  imageMode && imageGenEnabled ? t.imageModePlaceholder : t.askAnything
                }
                rows={1}
                dir="auto"
                className="max-h-[180px] w-full resize-none bg-transparent px-1.5 py-1 text-[15px] leading-relaxed text-white placeholder:text-[#6E7681] focus:outline-none"
              />

              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                {/* Quota progress bar */}
                <div className="flex min-w-0 items-center gap-2.5 text-[11.5px] text-[#6E7681]">
                  <div className="hidden h-1 w-14 overflow-hidden rounded-full bg-white/[0.08] sm:block">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isChatQuotaExhausted
                          ? 'bg-red-400'
                          : remainingQuota <= 4
                            ? 'bg-amber-400'
                            : 'bg-[#8AB4F8]'
                      }`}
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                  <span className="truncate tabular-nums whitespace-nowrap">
                    {imageMode && imageGenEnabled
                      ? `${remainingImages}/${FREE_IMAGE_DAILY_LIMIT} ${t.freeImagesLeft}`
                      : `${remainingQuota}/${dailyLimit} ${t.leftToday} · ${remainingMedia}/${dailyMediaLimit}`}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {/* Attach Image from Gallery (unified 4/day media quota) */}
                  <button
                    type="button"
                    disabled={isMediaQuotaExhausted || isChatQuotaExhausted}
                    onClick={() => {
                      if (isMediaQuotaExhausted) {
                        showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
                        return;
                      }
                      galleryInputRef.current?.click();
                    }}
                    title={isMediaQuotaExhausted ? t.mediaLimitTitle : t.attachImage}
                    aria-label={t.attachImage}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#C4C9D0] transition-colors hover:bg-white/[0.09] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ImageIcon className="h-4 w-4" />
                  </button>

                  {/* Upload File (unified 4/day media quota) */}
                  <button
                    type="button"
                    disabled={isMediaQuotaExhausted || isChatQuotaExhausted}
                    onClick={() => {
                      if (isMediaQuotaExhausted) {
                        showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
                        return;
                      }
                      fileUploadInputRef.current?.click();
                    }}
                    title={isMediaQuotaExhausted ? t.mediaLimitTitle : t.uploadFile}
                    aria-label={t.uploadFile}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#C4C9D0] transition-colors hover:bg-white/[0.09] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>

                  {/* Camera Capture (permission requested ONLY on click, unified 4/day media quota) */}
                  <button
                    type="button"
                    disabled={isMediaQuotaExhausted || isChatQuotaExhausted}
                    onClick={() => {
                      if (isMediaQuotaExhausted) {
                        showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
                        return;
                      }
                      setCameraModalOpen(true);
                    }}
                    title={isMediaQuotaExhausted ? t.mediaLimitTitle : t.cameraCapture}
                    aria-label={t.cameraCapture}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#C4C9D0] transition-colors hover:bg-white/[0.09] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                  </button>

                  {/* Optional Feature-Flagged Image Generation Mode Toggle */}
                  {imageGenEnabled && (
                    <button
                      type="button"
                      onClick={() => setImageMode((m) => !m)}
                      title={t.imageModeToggle}
                      aria-label={t.imageModeToggle}
                      aria-pressed={imageMode}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                        imageMode
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/[0.1] bg-white/[0.04] text-[#C4C9D0] hover:bg-white/[0.09] hover:text-white'
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                  )}

                  {/* Live Talk Microphone Button */}
                  <button
                    type="button"
                    onClick={handleToggleLiveTalk}
                    disabled={isVoiceQuotaExhausted || isChatQuotaExhausted}
                    title={isVoiceQuotaExhausted ? t.voiceLimitTitle : t.liveTalk}
                    aria-label={t.liveTalk}
                    aria-pressed={liveTalkOpen}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      liveTalkOpen
                        ? 'border-[#8AB4F8]/60 bg-[#8AB4F8]/20 text-[#8AB4F8]'
                        : 'border-white/[0.1] bg-white/[0.04] text-[#C4C9D0] hover:bg-white/[0.09] hover:text-white'
                    }`}
                  >
                    <Mic className="h-4 w-4" />
                  </button>

                  {streaming ? (
                    <button
                      type="button"
                      onClick={handleStopStreaming}
                      aria-label={t.stop}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0B0D10] transition-colors hover:bg-[#D2D6DC] cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        imageMode && imageGenEnabled
                          ? handleSendOptionalImage(input)
                          : void sendMessage(input)
                      }
                      disabled={
                        (!input.trim() && !pendingAttachment) ||
                        (imageMode && imageGenEnabled
                          ? remainingImages <= 0
                          : isChatQuotaExhausted || cooldownSec > 0)
                      }
                      aria-label={t.send}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8AB4F8] text-[#0B0D10] transition-colors hover:bg-[#A6C7FA] disabled:bg-white/[0.08] disabled:text-[#6E7681] disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Footer (also serves as hidden 5-tap entry to Developer Room) */}
        <footer className="shrink-0 px-4 pb-3 pt-1 text-center text-[11.5px] text-[#6E7681]">
          <span
            onClick={handleFooterSecretTap}
            className="select-none cursor-default"
          >
            {formatDevelopedByLine(systemConfig.developerName)}
          </span>
        </footer>
        </div>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialTab={settingsTab}
        t={t}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        provider={provider}
        model={model}
        customBaseUrl={customBaseUrl}
        apiKey={apiKey}
        keyMask={keyMask}
        lastTestOk={lastTestOk}
        lastTestedAt={lastTestedAt}
        onSaveApiSettings={handleSaveApiSettings}
        onRemoveApiKey={handleRemoveApiKey}
        biometricEnabled={biometricEnabled}
        onBiometricChange={setBiometricEnabled}
        userSession={userSession}
        oauthAvailable={oauthAvailable}
        callbackUrl={callbackUrl}
        onOAuthConnected={refreshAuthStatus}
        onContinueGuest={handleContinueAsGuest}
        onSignOut={handleSignOut}
        updates={updates}
        onClearHistory={handleClearHistory}
        onOpenDeveloperRoom={() => setDevRoomOpen(true)}
      />

      {/* Hidden Face-Verified Developer Room */}
      <DeveloperRoomModal
        isOpen={devRoomOpen}
        onClose={() => setDevRoomOpen(false)}
        localMetrics={metrics}
        sessions={sessions}
        imageCount={images.length}
        dailyUsed={quota.used}
        dailyLimit={dailyLimit}
        isUnlimited={isUnlimited}
        activeProvider={provider}
        activeModel={model}
        hasOwnApiKey={hasOwnApiKey}
        systemConfig={systemConfig}
        updates={updates}
        onConfigUpdated={(cfg, published) => {
          setSystemConfig(cfg);
          setUpdates(published);
          try {
            localStorage.setItem(CONFIG_OVERRIDE_KEY, JSON.stringify(cfg));
            localStorage.setItem(UPDATES_OVERRIDE_KEY, JSON.stringify(published));
          } catch {
            // Ignore storage quota issues
          }
        }}
        onResetLocalQuota={() => {
          setQuota(resetDailyQuota());
          setVoiceQuota(resetVoiceQuota());
          setMediaQuota(resetMediaQuota());
          setImageQuota(resetFreeImageQuota());
          saveLastMessageSentAt(0);
          setLastSentAt(0);
          setCooldownSec(0);
        }}
        onResetLocalMetrics={() => {
          resetLocalMetrics();
          setMetrics(loadLocalMetrics());
        }}
        onReloadFromBackup={() => {
          setSessions(loadChatSessions());
          setImages(loadGeneratedImages());
          setQuota(loadDailyQuota());
          setVoiceQuota(loadVoiceQuota());
          setMediaQuota(loadMediaQuota());
          setImageQuota(loadFreeImageQuota());
          setMetrics(loadLocalMetrics());
          const prefs = loadPrefs();
          setLanguage(prefs.language || 'en');
          setProvider(prefs.provider || 'gemini');
          setModel(prefs.model || PROVIDER_PRESETS.gemini.defaultModel);
          setCustomBaseUrl(prefs.customBaseUrl || '');
          const cfg = loadConfigOverride();
          if (cfg) setSystemConfig(cfg);
          const upds = loadUpdatesOverride();
          if (upds) setUpdates(upds);
        }}
      />

      {/* On-demand Camera Capture Modal */}
      <CameraCaptureModal
        isOpen={cameraModalOpen}
        t={t}
        onClose={() => setCameraModalOpen(false)}
        onCaptured={(att) => {
          if (isMediaQuotaExhausted) {
            showNotice(`${t.mediaLimitTitle} · ${t.resetsIn} ${resetCountdown}`, 3200);
            return;
          }
          setPendingAttachment(att);
        }}
      />

      {/* Native-like Export & Web Share Modal */}
      <ExportChatModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        session={activeSession}
        t={t}
        isRtl={isRtl}
        onFeedback={(msg) => showNotice(msg)}
      />
     <div
        dir="rtl"
        className="my-4 flex flex-col items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 text-center"
      >
        <a
          href="https://github.com/samahrayan02-sys/nova-chat-pwa/releases/download/v1.0.0/Nova-Chat-signed.apk"
          target="_blank"
          rel="noopener noreferrer"
          download="Nova-Chat-signed.apk"
          className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
        >
          تحميل Nova Chat v1.0.0 (APK)
        </a>
        <p className="text-xs text-zinc-400">
          تثبيت مباشر لأندرويد (قد تحتاج لتفعيل Install unknown apps)
        </p>
        <code className="break-all text-[11px] text-zinc-300">
          SHA-256: 682e3aa90ba59857f5e57d730f983aefc2e75317f357194b4de73ca32b58b543
        </code>
      </div>
  );
}


  );
}
