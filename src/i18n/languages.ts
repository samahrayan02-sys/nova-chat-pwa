export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
}

export const WORLD_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', rtl: true },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', rtl: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego' },
  { code: 'tl', name: 'Filipino', nativeName: 'Tagalog' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ' },
  { code: 'km', name: 'Khmer', nativeName: 'ភាសាខ្មែរ' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақ' },
  { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbek' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali' },
  { code: 'ckb', name: 'Kurdish (Sorani)', nativeName: 'کوردی', rtl: true },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', rtl: true },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', rtl: true },
];

export interface TranslationStrings {
  appName: string;
  newChat: string;
  imageGen: string;
  chatHistory: string;
  noHistory: string;
  settings: string;
  welcomeHeadline: string;
  welcomeSubtitle: string;
  askAnything: string;
  send: string;
  stop: string;
  thinking: string;
  leftToday: string;
  unlimitedMessages: string;
  cooldownNotice: string; // use {s} placeholder
  dailyLimitTitle: string;
  dailyLimitDesc: string;
  addFreeKeyCta: string;
  addApiKeyNotice: string;
  openSettings: string;
  developedBy: string;
  autoLanguageNote: string;
  copyCode: string;
  copied: string;
  regenerate: string;
  deleteChat: string;
  clearHistory: string;
  guestLabel: string;
  localSession: string;
  // Errors
  invalidKeyError: string;
  rateLimitError: string;
  maintenanceError: string;
  // Settings
  tabGeneral: string;
  tabApi: string;
  tabSecurity: string;
  tabAccount: string;
  tabUpdates: string;
  tabAbout: string;
  languageLabel: string;
  languageSearch: string;
  providerLabel: string;
  modelLabel: string;
  singleKeyLabel: string;
  ownKeyUnlimitedHint: string;
  usingBuiltInQuotaHint: string;
  saveKey: string;
  testConnection: string;
  removeKey: string;
  encryptedLocalNote: string;
  biometricTitle: string;
  biometricDesc: string;
  enableBiometrics: string;
  disableBiometrics: string;
  unlockApp: string;
  skipUnlock: string;
  accountTitle: string;
  accountDesc: string;
  signInOAuth: string;
  continueGuest: string;
  signOut: string;
  updatesTitle: string;
  updatesDesc: string;
  developerRoom: string;
  // Image Studio
  imageStudioTitle: string;
  imageStudioSubtitle: string;
  imagePromptPlaceholder: string;
  generateImage: string;
  generatingImage: string;
  styleLabel: string;
  aspectRatioLabel: string;
  galleryTitle: string;
  emptyGallery: string;
  downloadImage: string;
  imageModeToggle: string;
  imageModePlaceholder: string;
  freeImagesLeft: string;
  freeImageLimitTitle: string;
  freeImageLimitDesc: string;
  imageLoading: string;
  imageLoadError: string;
  listen: string;
  stopSpeaking: string;
  ttsUnsupported: string;
  positiveRewrite: string;
  rewriting: string;
  originalVersion: string;
  positiveVersion: string;
  liveTalk: string;
  liveTalkListening: string;
  liveTalkThinking: string;
  liveTalkSpeaking: string;
  liveTalkStop: string;
  liveTalkHint: string;
  micUnsupported: string;
  micDenied: string;
  micError: string;
  muteMic: string;
  unmuteMic: string;
  micMuted: string;
  endCall: string;
  voiceQuotaLeft: string;
  voiceLimitTitle: string;
  voiceLimitDesc: string;
  resetsIn: string;
  youSaid: string;
  assistantReply: string;
  attachImage: string;
  uploadFile: string;
  cameraCapture: string;
  switchCamera: string;
  takePhoto: string;
  cameraUnsupported: string;
  cameraDenied: string;
  mediaReadError: string;
  mediaQuotaLeft: string;
  mediaLimitTitle: string;
  mediaLimitDesc: string;
  removeAttachment: string;
  installApp: string;
  offlineNotice: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  // Suggestions
  sug1Title: string;
  sug1Prompt: string;
  sug2Title: string;
  sug2Prompt: string;
  sug3Title: string;
  sug3Prompt: string;
  sug4Title: string;
  sug4Prompt: string;
  // Welcome & Onboarding
  welcomeSubtitleClean: string;
  continueWithGoogle: string;
  orDivider: string;
  continueAsGuest: string;
  guestDailyLimitTag: string;
  termsNotice: string;
  termsOfService: string;
  andWord: string;
  privacyPolicy: string;
  signInGoogleTitle: string;
  signInGoogleSubtitle: string;
  googleAccountName: string;
  googleAccountEmail: string;
  confirmGoogleSignIn: string;
  cancel: string;
  close: string;
  termsModalTitle: string;
  privacyModalTitle: string;
  skip: string;
  welcomeGreeting: string;
  welcomeToNovaChat: string;
  // Offline queue, connection, drafts, export & sharing
  onlineLabel: string;
  offlineLabel: string;
  reconnectedLabel: string;
  reconnectedMessage: string;
  queuedLabel: string;
  queuedBadge: string;
  retryNow: string;
  editDraft: string;
  cancelQueued: string;
  sendNow: string;
  queuedOfflineNotice: string;
  exportShareTitle: string;
  shareConversation: string;
  copyConversation: string;
  downloadFileLabel: string;
  exportSuccessNotice: string;
  sharedNotice: string;
  copiedFullNotice: string;
  shareFailedNotice: string;
  offlineExportHint: string;
  shareMessage: string;
  draftSaved: string;
  // About & Independent Project Metadata
  aboutTitle: string;
  aboutDesc: string;
  independentProjectNote: string;
  supportContactLabel: string;
  supportContactPlaceholder: string;
  appVersionLabel: string;
  legalSectionLabel: string;
}

const EN: TranslationStrings = {
  appName: 'Nova Chat',
  newChat: 'New Chat',
  imageGen: 'Image Generation',
  chatHistory: 'History',
  noHistory: 'Your conversations will appear here.',
  settings: 'Settings',
  welcomeHeadline: 'How can Nova Chat help you today?',
  welcomeSubtitle: 'Fast, private AI conversations and voice chat in any language.',
  askAnything: 'Message Nova Chat...',
  send: 'Send',
  stop: 'Stop',
  thinking: 'Thinking',
  leftToday: 'left today',
  unlimitedMessages: 'Unlimited',
  cooldownNotice: 'Please wait {s}s before sending your next message.',
  dailyLimitTitle: 'Daily limit reached (20/20 messages)',
  dailyLimitDesc:
    'You have used all 20 messages allowed today. Your daily limit will reset automatically tomorrow.',
  addFreeKeyCta: 'Open Settings',
  addApiKeyNotice: 'Connect your API key in Settings to start chatting.',
  openSettings: 'Open Settings',
  developedBy: 'Developed by Rayan Samah | Zynex AI',
  autoLanguageNote: 'Replies automatically match the language of your message.',
  copyCode: 'Copy',
  copied: 'Copied',
  regenerate: 'Retry',
  deleteChat: 'Delete',
  clearHistory: 'Clear History',
  guestLabel: 'Guest',
  localSession: 'Local session',
  invalidKeyError:
    'عذراً، الخدمة قيد التحديث حالياً وستعود للعمل قريباً. يرجى المحاولة مرة أخرى لاحقاً.',
  rateLimitError:
    'تشهد الخدمة ضغطاً كبيراً حالياً وجارٍ تحديثها قريباً. يرجى المحاولة مرة أخرى بعد قليل.',
  maintenanceError: 'Nova Chat is temporarily paused for maintenance. Please check back shortly.',
  tabGeneral: 'Language',
  tabApi: 'API Key',
  tabSecurity: 'Biometrics',
  tabAccount: 'Account',
  tabUpdates: 'Updates',
  tabAbout: 'About',
  languageLabel: 'Application language',
  languageSearch: 'Search languages...',
  providerLabel: 'AI Provider',
  modelLabel: 'Model',
  singleKeyLabel: 'Admin / Developer Override Key (Optional)',
  ownKeyUnlimitedHint: 'Developer override key active. Replacing or removing it updates the connection immediately.',
  usingBuiltInQuotaHint:
    'Connected via the centralized server key (GEMINI_API_KEY). Daily limit: 20 messages per user.',
  saveKey: 'Save Encrypted Key',
  testConnection: 'Test Connection',
  removeKey: 'Remove Key',
  encryptedLocalNote: 'Encrypted locally on this device with AES-GCM 256-bit.',
  biometricTitle: 'Biometric Lock',
  biometricDesc:
    'Protect Nova Chat, your saved conversations, and your API key screen with Face ID, Touch ID, or Windows Hello.',
  enableBiometrics: 'Enable Biometric Lock',
  disableBiometrics: 'Disable Biometric Lock',
  unlockApp: 'Unlock with Biometrics',
  skipUnlock: 'Continue without Biometrics',
  accountTitle: 'Account & Sign In',
  accountDesc: 'Sign in with OAuth 2.0 or use Guest mode for instant local access.',
  signInOAuth: 'Sign in with GitHub (OAuth 2.0)',
  continueGuest: 'Continue as Guest',
  signOut: 'Sign Out',
  updatesTitle: 'Release Updates',
  updatesDesc: 'Published notes from Nova Chat.',
  developerRoom: 'Developer Room',
  imageStudioTitle: 'Image Generation',
  imageStudioSubtitle:
    'Create anime illustrations, cinematic photography, digital art, and 3D isometric scenes.',
  imagePromptPlaceholder: 'Describe the image you want to create...',
  generateImage: 'Generate Image',
  generatingImage: 'Generating...',
  styleLabel: 'Style',
  aspectRatioLabel: 'Aspect Ratio',
  galleryTitle: 'Recent Creations',
  emptyGallery: 'Generated images are saved locally on your device.',
  downloadImage: 'Download',
  imageModeToggle: 'Image',
  imageModePlaceholder: 'Describe the image you want to create...',
  freeImagesLeft: 'free images left today',
  freeImageLimitTitle: 'Daily free image limit reached (5/5)',
  freeImageLimitDesc:
    'You have created all 5 free images allowed today. Your free image quota resets automatically tomorrow.',
  imageLoading: 'Creating your image...',
  imageLoadError: 'Could not load this image right now. Please tap Retry.',
  listen: 'Listen',
  stopSpeaking: 'Stop',
  ttsUnsupported: 'Voice playback is not supported in this browser.',
  positiveRewrite: 'Positive',
  rewriting: 'Rewriting...',
  originalVersion: 'Original',
  positiveVersion: 'Positive',
  liveTalk: 'Live Talk',
  liveTalkListening: 'Listening... speak now',
  liveTalkThinking: 'Thinking...',
  liveTalkSpeaking: 'Speaking reply...',
  liveTalkStop: 'End',
  liveTalkHint: 'Speak your message naturally.',
  micUnsupported: 'Voice recognition is not supported on this browser or WebView.',
  micDenied: 'Microphone permission was denied. Allow microphone access in browser/app settings.',
  micError: 'Could not capture audio. Please try again.',
  muteMic: 'Mute',
  unmuteMic: 'Unmute',
  micMuted: 'Microphone muted',
  endCall: 'End Call',
  voiceQuotaLeft: 'voice turns left',
  voiceLimitTitle: 'Daily Live Talk limit reached',
  voiceLimitDesc:
    'You have used your Live Talk allowance for today. Voice mode unlocks automatically when the timer resets.',
  resetsIn: 'Resets in',
  youSaid: 'You',
  assistantReply: 'Nova Chat',
  attachImage: 'Attach Image',
  uploadFile: 'Upload File',
  cameraCapture: 'Camera',
  switchCamera: 'Flip',
  takePhoto: 'Capture',
  cameraUnsupported: 'Camera is not supported on this browser or WebView.',
  cameraDenied: 'Camera permission was denied. Allow camera access in browser/app settings.',
  mediaReadError: 'Could not read the selected file or photo.',
  mediaQuotaLeft: 'media left',
  mediaLimitTitle: 'Daily media limit reached (4/4)',
  mediaLimitDesc:
    'You have used your daily media allowance for images, files, and camera captures. Normal text chat remains available.',
  removeAttachment: 'Remove attachment',
  installApp: 'Install App',
  offlineNotice: 'Offline mode — check your internet connection to send messages.',
  iosInstallStep1: 'Tap the Share button in your browser toolbar.',
  iosInstallStep2: 'Scroll down and select "Add to Home Screen".',
  sug1Title: 'Explain a concept',
  sug1Prompt: 'Explain how WebCrypto AES-GCM encryption protects data locally in the browser.',
  sug2Title: 'Write clean code',
  sug2Prompt: 'Write a fast TypeScript debounce hook for React with proper cleanup and strict types.',
  sug3Title: 'Draft a launch plan',
  sug3Prompt: 'Outline a concise 7-day launch checklist for a new AI web product.',
  sug4Title: 'Ask about my creator',
  sug4Prompt: 'Who made you and what can you do?',
  welcomeSubtitleClean: 'Your smart AI assistant, anytime.',
  continueWithGoogle: 'Continue with Google',
  orDivider: 'OR',
  continueAsGuest: 'Continue as Guest',
  guestDailyLimitTag: 'Try immediately with 20 daily messages',
  termsNotice: 'By continuing, you agree to our',
  termsOfService: 'Terms of Service',
  andWord: 'and',
  privacyPolicy: 'Privacy Policy',
  signInGoogleTitle: 'Sign in with Google',
  signInGoogleSubtitle: 'Connect your Google account to sync your profile and preferences.',
  googleAccountName: 'Full Name',
  googleAccountEmail: 'Email Address',
  confirmGoogleSignIn: 'Sign In with Google',
  cancel: 'Cancel',
  close: 'Close',
  termsModalTitle: 'Terms of Service',
  privacyModalTitle: 'Privacy Policy',
  skip: 'Skip',
  welcomeGreeting: 'Welcome',
  welcomeToNovaChat: 'Welcome to Nova Chat',
  onlineLabel: 'Online',
  offlineLabel: 'Offline',
  reconnectedLabel: 'Back online',
  reconnectedMessage: 'Connection restored — queued messages can be sent now.',
  queuedLabel: 'queued',
  queuedBadge: 'Queued offline',
  retryNow: 'Retry',
  editDraft: 'Edit',
  cancelQueued: 'Remove',
  sendNow: 'Send now',
  queuedOfflineNotice: 'Saved offline — queued to send automatically when connected.',
  exportShareTitle: 'Export & Share',
  shareConversation: 'Share Conversation',
  copyConversation: 'Copy Full Chat (Markdown)',
  downloadFileLabel: 'Save file to device',
  exportSuccessNotice: 'Exported file ready.',
  sharedNotice: 'Shared.',
  copiedFullNotice: 'Full conversation copied to clipboard.',
  shareFailedNotice: 'Unable to share on this device.',
  offlineExportHint: 'Works offline using locally stored chat history.',
  shareMessage: 'Share',
  draftSaved: 'Draft',
  aboutTitle: 'About Nova Chat',
  aboutDesc: 'Independent AI chat workspace built for speed, offline resilience, and privacy.',
  independentProjectNote: 'Independent AI Project — Developed and maintained independently with no formal corporate registration.',
  supportContactLabel: 'Support & Contact',
  supportContactPlaceholder: '[Add your real support email here before store release — e.g. support@yourdomain.com]',
  appVersionLabel: 'App Version',
  legalSectionLabel: 'Legal & Privacy',
};

const TRANSLATIONS: Record<string, Partial<TranslationStrings>> = {
  en: EN,
  ar: {
    appName: 'Nova Chat',
    newChat: 'محادثة جديدة',
    imageGen: 'إنشاء الصور',
    chatHistory: 'السجل',
    noHistory: 'ستظهر محادثاتك السابقة هنا.',
    settings: 'الإعدادات',
    welcomeHeadline: 'بماذا يمكن أن يساعدك Nova Chat اليوم؟',
    welcomeSubtitle: 'محادثات ذكاء اصطناعي سريعة وخاصة بأي لغة.',
    askAnything: 'اكتب رسالتك إلى Nova Chat...',
    send: 'إرسال',
    stop: 'إيقاف',
    thinking: 'جاري التفكير',
    leftToday: 'متبقية اليوم',
    unlimitedMessages: 'غير محدود',
    cooldownNotice: 'يرجى الانتظار {s} ثانية قبل إرسال الرسالة التالية.',
    dailyLimitTitle: 'تم الوصول للحد اليومي (20/20 رسالة)',
    dailyLimitDesc:
      'لقد استخدمت جميع الرسائل المسموح بها اليوم (20 رسالة لكل مستخدم). سيتجدد الحد تلقائياً غداً.',
    addFreeKeyCta: 'فتح الإعدادات',
    addApiKeyNotice: 'أضف مفتاح API الخاص بك في الإعدادات لبدء المحادثة.',
    openSettings: 'فتح الإعدادات',
    developedBy: 'Developed by Rayan Samah | Zynex AI',
    autoLanguageNote: 'يرد الذكاء الاصطناعي تلقائياً بنفس اللغة التي تكتب بها.',
    copyCode: 'نسخ',
    copied: 'تم النسخ',
    regenerate: 'إعادة المحاولة',
    deleteChat: 'حذف',
    clearHistory: 'مسح السجل',
    guestLabel: 'ضيف',
    localSession: 'جلسة محلية',
    invalidKeyError:
      'عذراً، الخدمة قيد التحديث حالياً وستعود للعمل قريباً. يرجى المحاولة مرة أخرى لاحقاً.',
    rateLimitError:
      'تشهد الخدمة ضغطاً كبيراً حالياً وجارٍ تحديثها قريباً. يرجى المحاولة مرة أخرى بعد قليل.',
    maintenanceError: 'تطبيق Nova Chat في وضع الصيانة مؤقتاً. يرجى المحاولة لاحقاً.',
    tabGeneral: 'اللغة',
    tabApi: 'مفتاح API',
    tabSecurity: 'البصمة',
    tabAccount: 'الحساب',
    tabUpdates: 'التحديثات',
    tabAbout: 'حول التطبيق',
    languageLabel: 'لغة التطبيق',
    languageSearch: 'ابحث عن لغة...',
    providerLabel: 'مزوّد الذكاء الاصطناعي',
    modelLabel: 'النموذج',
    singleKeyLabel: 'مفتاح API بديل (للمطوّر / الأدمن فقط)',
    ownKeyUnlimitedHint: 'تم تفعيل مفتاح بديل محلياً للمطوّر. يمكنك استبداله أو حذفه للعودة للمفتاح المركزي.',
    usingBuiltInQuotaHint:
      'يعمل التطبيق تلقائياً عبر المفتاح المركزي المحمي على السيرفر (GEMINI_API_KEY) بحد 20 رسالة يومياً.',
    saveKey: 'حفظ المفتاح مشفراً',
    testConnection: 'اختبار الاتصال',
    removeKey: 'حذف المفتاح',
    encryptedLocalNote: 'مشفّر محلياً على هذا الجهاز بمعيار AES-GCM 256-bit.',
    biometricTitle: 'قفل البصمة البيومتري',
    biometricDesc:
      'احمِ التطبيق والمحادثات وشاشة المفتاح باستخدام Face ID أو Touch ID أو Windows Hello.',
    enableBiometrics: 'تفعيل قفل البصمة',
    disableBiometrics: 'تعطيل قفل البصمة',
    unlockApp: 'فتح بالبصمة',
    skipUnlock: 'المتابعة بدون بصمة',
    accountTitle: 'الحساب وتسجيل الدخول',
    accountDesc: 'سجّل الدخول عبر OAuth 2.0 أو استخدم وضع الضيف للوصول الفوري.',
    signInOAuth: 'تسجيل الدخول عبر GitHub (OAuth 2.0)',
    continueGuest: 'الدخول السريع كضيف',
    signOut: 'تسجيل الخروج',
    updatesTitle: 'سجل التحديثات',
    updatesDesc: 'التحديثات المنشورة في Nova Chat.',
    developerRoom: 'غرفة المطور',
    imageStudioTitle: 'إنشاء الصور',
    imageStudioSubtitle: 'أنشئ صور أنمي وتصوير سينمائي وفن رقمي ومشاهد ثلاثية الأبعاد.',
    imagePromptPlaceholder: 'صف الصورة التي تريد إنشاءها...',
    generateImage: 'إنشاء الصورة',
    generatingImage: 'جاري الإنشاء...',
    styleLabel: 'الأسلوب',
    aspectRatioLabel: 'نسبة الأبعاد',
    galleryTitle: 'أحدث الصور',
    emptyGallery: 'تُحفظ الصور المُنشأة محلياً على جهازك.',
    downloadImage: 'تحميل',
    imageModeToggle: 'صورة',
    imageModePlaceholder: 'صف الصورة التي تريد إنشاءها...',
    freeImagesLeft: 'صور مجانية متبقية اليوم',
    freeImageLimitTitle: 'تم الوصول للحد اليومي للصور المجانية (5/5)',
    freeImageLimitDesc:
      'لقد أنشأت جميع الصور المجانية المتاحة اليوم (5 صور). سيتجدد الرصيد تلقائياً غداً.',
    imageLoading: 'جاري إنشاء الصورة...',
    imageLoadError: 'تعذّر تحميل الصورة الآن. اضغط إعادة المحاولة.',
    listen: 'استماع',
    stopSpeaking: 'إيقاف',
    ttsUnsupported: 'قراءة الصوت غير مدعومة في هذا المتصفح.',
    positiveRewrite: 'إيجابي',
    rewriting: 'جاري الصياغة...',
    originalVersion: 'الأصلية',
    positiveVersion: 'الإيجابية',
    liveTalk: 'تكلم أونلاين',
    liveTalkListening: 'جاري الاستماع... تكلّم الآن',
    liveTalkThinking: 'جاري التفكير...',
    liveTalkSpeaking: 'جاري قراءة الرد...',
    liveTalkStop: 'إيقاف',
    liveTalkHint: 'تحدث برسالتك بشكل طبيعي.',
    micUnsupported: 'التعرف الصوتي غير مدعوم في هذا المتصفح أو WebView.',
    micDenied: 'تم رفض إذن الميكروفون. فعّل إذن الميكروفون من إعدادات المتصفح أو التطبيق.',
    micError: 'تعذّر التقاط الصوت. يرجى المحاولة مرة أخرى.',
    muteMic: 'كتم',
    unmuteMic: 'إلغاء الكتم',
    micMuted: 'الميكروفون مكتوم',
    endCall: 'إنهاء المكالمة',
    voiceQuotaLeft: 'جولة صوتية متبقية',
    voiceLimitTitle: 'تم الوصول للحد اليومي لوضع تكلم أونلاين',
    voiceLimitDesc:
      'لقد استهلكت رصيد المحادثة الصوتية اليوم. سيُفتح الوضع تلقائياً عند انتهاء عدّاد التجديد.',
    resetsIn: 'يتجدد خلال',
    youSaid: 'أنت',
    assistantReply: 'Nova Chat',
    attachImage: 'إرفاق صورة',
    uploadFile: 'رفع ملف',
    cameraCapture: 'الكاميرا',
    switchCamera: 'تبديل',
    takePhoto: 'التقاط',
    cameraUnsupported: 'الكاميرا غير مدعومة في هذا المتصفح أو WebView.',
    cameraDenied: 'تم رفض إذن الكاميرا. فعّل إذن الكاميرا من إعدادات المتصفح أو التطبيق.',
    mediaReadError: 'تعذّرت قراءة الملف أو الصورة المختارة.',
    mediaQuotaLeft: 'وسائط متبقية',
    mediaLimitTitle: 'تم الوصول للحد اليومي للوسائط (4/4)',
    mediaLimitDesc:
      'لقد استهلكت رصيد إرفاق الصور والملفات والتصوير اليوم. الدردشة النصية العادية ما زالت متاحة بشكل طبيعي.',
    removeAttachment: 'إزالة المرفق',
    installApp: 'تثبيت التطبيق',
    offlineNotice: 'وضع عدم الاتصال — تحقق من اتصال الإنترنت لإرسال الرسائل.',
    iosInstallStep1: 'اضغط على زر المشاركة (Share) في شريط المتصفح.',
    iosInstallStep2: 'اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).',
    sug1Title: 'اشرح مفهوماً تقنياً',
    sug1Prompt: 'اشرح ببساطة كيف يعمل تشفير AES-GCM لحماية البيانات محلياً في المتصفح.',
    sug2Title: 'اكتب كوداً نظيفاً',
    sug2Prompt: 'اكتب React Hook بلغة TypeScript لوظيفة debounce مع تنظيف الذاكرة بشكل صحيح.',
    sug3Title: 'خطة إطلاق سريعة',
    sug3Prompt: 'ضع خطة إطلاق عملية من 7 أيام لتطبيق ويب جديد للذكاء الاصطناعي.',
    sug4Title: 'من صنعك؟',
    sug4Prompt: 'من صنعك وما هي أبرز قدراتك؟',
    welcomeSubtitleClean: 'مساعدك الذكي، في أي وقت.',
    continueWithGoogle: 'المتابعة باستخدام Google',
    orDivider: 'أو',
    continueAsGuest: 'المتابعة كضيف',
    guestDailyLimitTag: 'جرّب فوراً مع حد 20 رسالة يومياً',
    termsNotice: 'بالمتابعة، أنت توافق على',
    termsOfService: 'شروط الخدمة',
    andWord: 'و',
    privacyPolicy: 'سياسة الخصوصية',
    signInGoogleTitle: 'تسجيل الدخول باستخدام Google',
    signInGoogleSubtitle: 'اربط حساب Google الخاص بك لمزامنة ملفك الشخصي وتفضيلاتك.',
    googleAccountName: 'الاسم الكامل',
    googleAccountEmail: 'البريد الإلكتروني',
    confirmGoogleSignIn: 'تأكيد تسجيل الدخول عبر Google',
    cancel: 'إلغاء',
    close: 'إغلاق',
    termsModalTitle: 'شروط الخدمة',
    privacyModalTitle: 'سياسة الخصوصية',
    skip: 'تخطي',
    welcomeGreeting: 'مرحباً',
    welcomeToNovaChat: 'مرحباً بك في نوفا شات',
    onlineLabel: 'متصل',
    offlineLabel: 'غير متصل',
    reconnectedLabel: 'عاد الاتصال',
    reconnectedMessage: 'عاد الاتصال بالإنترنت — يمكنك إرسال الرسائل المؤجلة الآن.',
    queuedLabel: 'في الانتظار',
    queuedBadge: 'محفوظ للإرسال عند الاتصال',
    retryNow: 'إعادة الإرسال',
    editDraft: 'تعديل',
    cancelQueued: 'حذف',
    sendNow: 'إرسال الآن',
    queuedOfflineNotice: 'أنت غير متصل — تم حفظ الرسالة في قائمة الانتظار للإرسال التلقائي عند عودة الإنترنت.',
    exportShareTitle: 'تصدير ومشاركة',
    shareConversation: 'مشاركة المحادثة',
    copyConversation: 'نسخ المحادثة كاملة (Markdown)',
    downloadFileLabel: 'حفظ كملف على الجهاز',
    exportSuccessNotice: 'تم حفظ الملف بنجاح.',
    sharedNotice: 'تمت المشاركة.',
    copiedFullNotice: 'تم نسخ المحادثة كاملة إلى الحافظة.',
    shareFailedNotice: 'تعذرت المشاركة على هذا الجهاز.',
    offlineExportHint: 'يعمل بدون إنترنت اعتماداً على السجل المحفوظ محلياً.',
    shareMessage: 'مشاركة',
    draftSaved: 'مسودة',
    aboutTitle: 'حول تطبيق Nova Chat',
    aboutDesc: 'مساحة دردشة ذكية مستقلة مصممة للسرعة والعمل بدون إنترنت وحماية الخصوصية.',
    independentProjectNote: 'مشروع ذكاء اصطناعي مستقل (Independent AI Project) — غير مسجل كشركة تجارية.',
    supportContactLabel: 'الدعم والتواصل',
    supportContactPlaceholder: '[أضف بريد الدعم الحقيقي هنا قبل النشر في المتاجر — مثال: support@yourdomain.com]',
    appVersionLabel: 'إصدار التطبيق',
    legalSectionLabel: 'الشروط والخصوصية',
  },
  fr: {
    newChat: 'Nouveau chat',
    imageGen: 'Génération d’images',
    chatHistory: 'Historique',
    noHistory: 'Vos conversations apparaîtront ici.',
    settings: 'Paramètres',
    welcomeHeadline: 'Comment puis-je vous aider aujourd’hui ?',
    welcomeSubtitle: 'Conversations IA rapides et création d’images dans toutes les langues.',
    askAnything: 'Écrire un message à Nova Chat...',
    send: 'Envoyer',
    stop: 'Arrêter',
    thinking: 'Réflexion',
    leftToday: 'restants aujourd’hui',
    unlimitedMessages: 'Illimité',
    cooldownNotice: 'Veuillez patienter {s}s avant le prochain message.',
    dailyLimitTitle: 'Limite quotidienne atteinte (20/20 messages)',
    dailyLimitDesc:
      'Vous avez utilisé vos 20 messages autorisés aujourd’hui. La limite sera réinitialisée demain.',
    addFreeKeyCta: 'Ouvrir les paramètres',
    openSettings: 'Ouvrir les paramètres',
    copyCode: 'Copier',
    copied: 'Copié',
    regenerate: 'Réessayer',
    deleteChat: 'Supprimer',
    clearHistory: 'Effacer l’historique',
    guestLabel: 'Invité',
    localSession: 'Session locale',
    tabGeneral: 'Langue',
    tabApi: 'Clé API',
    tabSecurity: 'Biométrie',
    tabAccount: 'Compte',
    tabUpdates: 'Mises à jour',
    languageLabel: 'Langue de l’application',
    languageSearch: 'Rechercher une langue...',
    saveKey: 'Enregistrer la clé',
    testConnection: 'Tester la connexion',
    removeKey: 'Supprimer la clé',
    ownKeyUnlimitedHint: 'Clé API personnelle active. Limite : 20 messages par jour par utilisateur.',
    usingBuiltInQuotaHint:
      'Limite quotidienne : 20 messages par jour par utilisateur (pause de 10s).',
    developerRoom: 'Salle Développeur',
    imageStudioTitle: 'Génération d’images',
    generateImage: 'Générer l’image',
    generatingImage: 'Génération...',
    continueGuest: 'Continuer en invité',
    signOut: 'Déconnexion',
  },
  es: {
    newChat: 'Nuevo chat',
    imageGen: 'Generación de imágenes',
    chatHistory: 'Historial',
    noHistory: 'Tus conversaciones aparecerán aquí.',
    settings: 'Configuración',
    welcomeHeadline: '¿En qué puedo ayudarte hoy?',
    welcomeSubtitle: 'Conversaciones rápidas de IA y creación de imágenes en cualquier idioma.',
    askAnything: 'Escribe un mensaje a Nova Chat...',
    send: 'Enviar',
    stop: 'Detener',
    thinking: 'Pensando',
    leftToday: 'restantes hoy',
    unlimitedMessages: 'Ilimitado',
    cooldownNotice: 'Espera {s}s antes de enviar tu siguiente mensaje.',
    dailyLimitTitle: 'Límite diario alcanzado (20/20 mensajes)',
    dailyLimitDesc:
      'Has utilizado los 20 mensajes permitidos hoy. Tu límite diario se restablecerá mañana.',
    addFreeKeyCta: 'Abrir configuración',
    openSettings: 'Abrir configuración',
    copyCode: 'Copiar',
    copied: 'Copiado',
    regenerate: 'Reintentar',
    deleteChat: 'Eliminar',
    clearHistory: 'Borrar historial',
    guestLabel: 'Invitado',
    localSession: 'Sesión local',
    tabGeneral: 'Idioma',
    tabApi: 'Clave API',
    tabSecurity: 'Biometría',
    tabAccount: 'Cuenta',
    tabUpdates: 'Actualizaciones',
    languageLabel: 'Idioma de la aplicación',
    languageSearch: 'Buscar idiomas...',
    saveKey: 'Guardar clave cifrada',
    testConnection: 'Probar conexión',
    removeKey: 'Eliminar clave',
    ownKeyUnlimitedHint: 'Clave API personal activa. Límite: 20 mensajes por día por usuario.',
    usingBuiltInQuotaHint:
      'Límite diario: 20 mensajes por día por usuario (espera de 10s).',
    developerRoom: 'Sala del Desarrollador',
    imageStudioTitle: 'Generación de imágenes',
    generateImage: 'Generar imagen',
    generatingImage: 'Generando...',
    continueGuest: 'Continuar como invitado',
    signOut: 'Cerrar sesión',
  },
  de: {
    newChat: 'Neuer Chat',
    imageGen: 'Bildgenerierung',
    chatHistory: 'Verlauf',
    noHistory: 'Deine Unterhaltungen erscheinen hier.',
    settings: 'Einstellungen',
    welcomeHeadline: 'Wobei kann ich dir heute helfen?',
    welcomeSubtitle: 'Schnelle KI-Chats und Bildgenerierung in jeder Sprache.',
    askAnything: 'Nachricht an Nova Chat...',
    send: 'Senden',
    stop: 'Stopp',
    thinking: 'Denkt nach',
    leftToday: 'heute übrig',
    unlimitedMessages: 'Unbegrenzt',
    cooldownNotice: 'Bitte warte {s}s bis zur nächsten Nachricht.',
    dailyLimitTitle: 'Tageslimit erreicht (20/20 Nachrichten)',
    dailyLimitDesc:
      'Du hast alle 20 erlaubten Nachrichten für heute genutzt. Das Limit wird morgen automatisch zurückgesetzt.',
    addFreeKeyCta: 'Gemini API-Schlüssel hinzufügen',
    openSettings: 'Einstellungen öffnen',
    copyCode: 'Kopieren',
    copied: 'Kopiert',
    regenerate: 'Erneut versuchen',
    deleteChat: 'Löschen',
    clearHistory: 'Verlauf löschen',
    tabGeneral: 'Sprache',
    tabApi: 'API-Schlüssel',
    tabSecurity: 'Biometrie',
    tabAccount: 'Konto',
    tabUpdates: 'Updates',
    languageLabel: 'App-Sprache',
    languageSearch: 'Sprachen suchen...',
    developerRoom: 'Entwicklerraum',
    imageStudioTitle: 'Bildgenerierung',
    generateImage: 'Bild erstellen',
    generatingImage: 'Wird erstellt...',
    continueGuest: 'Als Gast fortfahren',
  },
  tr: {
    newChat: 'Yeni Sohbet',
    imageGen: 'Görsel Oluşturma',
    chatHistory: 'Geçmiş',
    noHistory: 'Sohbetleriniz burada görünecek.',
    settings: 'Ayarlar',
    welcomeHeadline: 'Bugün size nasıl yardımcı olabilirim?',
    welcomeSubtitle: 'Her dilde hızlı yapay zeka sohbetleri ve görsel üretimi.',
    askAnything: 'Nova Chat’e mesaj yaz...',
    send: 'Gönder',
    stop: 'Durdur',
    thinking: 'Düşünüyor',
    leftToday: 'bugün kalan',
    unlimitedMessages: 'Sınırsız',
    cooldownNotice: 'Sonraki mesaj için lütfen {s} saniye bekleyin.',
    dailyLimitTitle: 'Günlük limite ulaşıldı (20/20 mesaj)',
    dailyLimitDesc:
      'Bugün izin verilen 20 mesaj hakkınızı kullandınız. Limit yarın otomatik olarak sıfırlanacaktır.',
    addFreeKeyCta: 'Gemini API Anahtarı Ekle',
    openSettings: 'Ayarları Aç',
    copyCode: 'Kopyala',
    copied: 'Kopyalandı',
    regenerate: 'Tekrar Dene',
    deleteChat: 'Sil',
    clearHistory: 'Geçmişi Temizle',
    tabGeneral: 'Dil',
    tabApi: 'API Anahtarı',
    tabSecurity: 'Biyometri',
    tabAccount: 'Hesap',
    tabUpdates: 'Güncellemeler',
    languageLabel: 'Uygulama dili',
    languageSearch: 'Dil ara...',
    developerRoom: 'Geliştirici Odası',
    imageStudioTitle: 'Görsel Oluşturma',
    generateImage: 'Görsel Oluştur',
    generatingImage: 'Oluşturuluyor...',
  },
  ru: {
    newChat: 'Новый чат',
    imageGen: 'Генерация изображений',
    chatHistory: 'История',
    noHistory: 'Здесь появятся ваши диалоги.',
    settings: 'Настройки',
    welcomeHeadline: 'Чем я могу помочь сегодня?',
    welcomeSubtitle: 'Быстрый ИИ-чат и создание изображений на любом языке.',
    askAnything: 'Сообщение для Nova Chat...',
    send: 'Отправить',
    stop: 'Стоп',
    thinking: 'Думает',
    leftToday: 'осталось сегодня',
    unlimitedMessages: 'Безлимит',
    cooldownNotice: 'Подождите {s} сек. перед следующим сообщением.',
    dailyLimitTitle: 'Дневной лимит исчерпан (20/20 сообщений)',
    dailyLimitDesc:
      'Вы использовали все 20 разрешённых сообщений на сегодня. Лимит обновится завтра.',
    addFreeKeyCta: 'Добавить ключ Gemini API',
    openSettings: 'Открыть настройки',
    copyCode: 'Копировать',
    copied: 'Скопировано',
    regenerate: 'Повторить',
    deleteChat: 'Удалить',
    clearHistory: 'Очистить историю',
    tabGeneral: 'Язык',
    tabApi: 'API-ключ',
    tabSecurity: 'Биометрия',
    tabAccount: 'Аккаунт',
    tabUpdates: 'Обновления',
    developerRoom: 'Комната разработчика',
    imageStudioTitle: 'Генерация изображений',
    generateImage: 'Создать изображение',
    generatingImage: 'Создание...',
  },
  'zh-CN': {
    newChat: '新对话',
    imageGen: '图像生成',
    chatHistory: '历史记录',
    noHistory: '您的对话记录将显示在这里。',
    settings: '设置',
    welcomeHeadline: '今天我可以帮你做什么？',
    welcomeSubtitle: '支持多语言的快速 AI 对话与图像生成。',
    askAnything: '给 Nova Chat 发送消息...',
    send: '发送',
    stop: '停止',
    thinking: '思考中',
    leftToday: '今日剩余',
    unlimitedMessages: '无限',
    cooldownNotice: '请等待 {s} 秒后再发送下一条消息。',
    dailyLimitTitle: '已达每日上限（20/20 条消息）',
    dailyLimitDesc:
      '您已用完今天允许的全部 20 条消息。每日额度将在明天自动重置。',
    addFreeKeyCta: '添加 Gemini API 密钥',
    openSettings: '打开设置',
    copyCode: '复制',
    copied: '已复制',
    regenerate: '重试',
    deleteChat: '删除',
    clearHistory: '清空记录',
    tabGeneral: '语言',
    tabApi: 'API 密钥',
    tabSecurity: '生物识别',
    tabAccount: '账户',
    tabUpdates: '更新',
    developerRoom: '开发者房间',
    imageStudioTitle: '图像生成',
    generateImage: '生成图像',
    generatingImage: '生成中...',
  },
  'zh-TW': {
    newChat: '新對話',
    imageGen: '圖像生成',
    chatHistory: '歷史紀錄',
    settings: '設定',
    welcomeHeadline: '今天我可以幫你什麼？',
    askAnything: '傳送訊息給 Nova Chat...',
    send: '傳送',
    stop: '停止',
    leftToday: '今日剩餘',
    unlimitedMessages: '無限',
    dailyLimitTitle: '今日 20 則免費訊息已用完',
    developerRoom: '開發者空間',
  },
  ja: {
    newChat: '新しいチャット',
    imageGen: '画像生成',
    chatHistory: '履歴',
    noHistory: '会話履歴がここに表示されます。',
    settings: '設定',
    welcomeHeadline: '今日は何をお手伝いできますか？',
    askAnything: 'Nova Chat にメッセージを送信...',
    send: '送信',
    stop: '停止',
    thinking: '思考中',
    leftToday: '本日の残り',
    unlimitedMessages: '無制限',
    cooldownNotice: '次のメッセージまで {s} 秒お待ちください。',
    dailyLimitTitle: '1日の上限に達しました（20/20件）',
    dailyLimitDesc:
      '本日利用可能な20件のメッセージをすべて使用しました。明日自動的にリセットされます。',
    addFreeKeyCta: 'Gemini APIキーを追加',
    openSettings: '設定を開く',
    tabGeneral: '言語',
    tabApi: 'API キー',
    tabSecurity: '生体認証',
    tabAccount: 'アカウント',
    tabUpdates: '更新情報',
    developerRoom: '開発者ルーム',
  },
  ko: {
    newChat: '새 채팅',
    imageGen: '이미지 생성',
    chatHistory: '기록',
    settings: '설정',
    welcomeHeadline: '오늘 무엇을 도와드릴까요?',
    askAnything: 'Nova Chat에 메시지 보내기...',
    send: '보내기',
    stop: '중지',
    leftToday: '오늘 남음',
    unlimitedMessages: '무제한',
    cooldownNotice: '다음 메시지를 보내기 전에 {s}초 기다려 주세요.',
    dailyLimitTitle: '일일 한도에 도달했습니다 (20/20개)',
    dailyLimitDesc:
      '오늘 허용된 20개의 메시지를 모두 사용했습니다. 내일 자동으로 초기화됩니다.',
    tabGeneral: '언어',
    tabApi: 'API 키',
    tabSecurity: '생체 인증',
    tabAccount: '계정',
    tabUpdates: '업데이트',
    developerRoom: '개발자 룸',
  },
  hi: {
    newChat: 'नई चैट',
    imageGen: 'छवि निर्माण',
    chatHistory: 'इतिहास',
    settings: 'सेटिंग्स',
    welcomeHeadline: 'आज मैं आपकी क्या मदद कर सकता हूँ?',
    askAnything: 'Nova Chat को संदेश भेजें...',
    send: 'भेजें',
    stop: 'रोकें',
    leftToday: 'आज शेष',
    unlimitedMessages: 'असीमित',
    cooldownNotice: 'कृपया अगला संदेश भेजने से पहले {s} सेकंड प्रतीक्षा करें।',
    dailyLimitTitle: 'दैनिक सीमा पूरी हो गई (20/20 संदेश)',
    dailyLimitDesc:
      'आपने आज अनुमत सभी 20 संदेशों का उपयोग कर लिया है। सीमा कल अपने आप रीसेट हो जाएगी।',
    tabGeneral: 'भाषा',
    tabApi: 'API कुंजी',
    tabSecurity: 'बायोमेट्रिक्स',
    tabAccount: 'खाता',
    tabUpdates: 'अपडेट्स',
    developerRoom: 'डेवलपर रूम',
  },
  pt: {
    newChat: 'Novo chat',
    imageGen: 'Geração de imagens',
    chatHistory: 'Histórico',
    settings: 'Configurações',
    welcomeHeadline: 'Como posso ajudar hoje?',
    askAnything: 'Mensagem para o Nova Chat...',
    send: 'Enviar',
    stop: 'Parar',
    leftToday: 'restantes hoje',
    unlimitedMessages: 'Ilimitado',
    cooldownNotice: 'Aguarde {s}s antes de enviar a próxima mensagem.',
    dailyLimitTitle: 'Limite diário atingido (20/20 mensagens)',
    dailyLimitDesc:
      'Você usou todas as 20 mensagens permitidas hoje. O limite será redefinido automaticamente amanhã.',
    tabGeneral: 'Idioma',
    tabApi: 'Chave API',
    tabSecurity: 'Biometria',
    tabAccount: 'Conta',
    tabUpdates: 'Atualizações',
    developerRoom: 'Sala do Desenvolvedor',
  },
  it: {
    newChat: 'Nuova chat',
    imageGen: 'Generazione immagini',
    chatHistory: 'Cronologia',
    settings: 'Impostazioni',
    welcomeHeadline: 'Come posso aiutarti oggi?',
    askAnything: 'Scrivi a Nova Chat...',
    send: 'Invia',
    stop: 'Ferma',
    leftToday: 'rimasti oggi',
    unlimitedMessages: 'Illimitato',
    cooldownNotice: 'Attendi {s}s prima del prossimo messaggio.',
    dailyLimitTitle: 'Limite giornaliero raggiunto (20/20 messaggi)',
    dailyLimitDesc:
      'Hai utilizzato tutti i 20 messaggi consentiti oggi. Il limite si azzererà automaticamente domani.',
    tabGeneral: 'Lingua',
    tabApi: 'Chiave API',
    tabSecurity: 'Biometria',
    tabAccount: 'Account',
    tabUpdates: 'Aggiornamenti',
    developerRoom: 'Stanza Sviluppatore',
  },
  fa: {
    newChat: 'گفتگوی جدید',
    imageGen: 'ساخت تصویر',
    chatHistory: 'تاریخچه',
    settings: 'تنظیمات',
    welcomeHeadline: 'امروز چطور می‌توانم کمکتان کنم؟',
    askAnything: 'پیام به Nova Chat...',
    send: 'ارسال',
    stop: 'توقف',
    leftToday: 'باقی‌مانده امروز',
    unlimitedMessages: 'نامحدود',
    cooldownNotice: 'لطفاً {s} ثانیه قبل از ارسال پیام بعدی صبر کنید.',
    dailyLimitTitle: '۲۰ پیام رایگان امروز تمام شد',
    tabGeneral: 'زبان',
    tabApi: 'کلید API',
    tabSecurity: 'بیومتریک',
    tabAccount: 'حساب',
    tabUpdates: 'به‌روزرسانی‌ها',
    developerRoom: 'اتاق توسعه‌دهنده',
  },
  ur: {
    newChat: 'نئی چیٹ',
    imageGen: 'تصویر بنائیں',
    chatHistory: 'تاریخچہ',
    settings: 'سیٹنگز',
    welcomeHeadline: 'آج میں آپ کی کیا مدد کر سکتا ہوں؟',
    askAnything: 'Nova Chat کو پیغام لکھیں...',
    send: 'بھیجیں',
    stop: 'روکیں',
    leftToday: 'آج باقی',
    unlimitedMessages: 'لامحدود',
    cooldownNotice: 'براہ کرم اگلا پیغام بھیجنے سے پہلے {s} سیکنڈ انتظار کریں۔',
    dailyLimitTitle: 'آج کے 20 مفت پیغامات ختم ہو گئے',
    tabGeneral: 'زبان',
    tabApi: 'API کی',
    tabSecurity: 'بائیومیٹرکس',
    tabAccount: 'اکاؤنٹ',
    tabUpdates: 'اپڈیٹس',
    developerRoom: 'ڈویلپر روم',
  },
  he: {
    newChat: 'צ׳אט חדש',
    imageGen: 'יצירת תמונות',
    chatHistory: 'היסטוריה',
    settings: 'הגדרות',
    welcomeHeadline: 'במה אוכל לעזור לך היום?',
    askAnything: 'הודעה ל-Nova Chat...',
    send: 'שלח',
    stop: 'עצור',
    leftToday: 'נותרו להיום',
    unlimitedMessages: 'ללא הגבלה',
    cooldownNotice: 'אנא המתן {s} שניות לפני ההודעה הבאה.',
    dailyLimitTitle: 'נוצלו 20 ההודעות החינמיות להיום',
    tabGeneral: 'שפה',
    tabApi: 'מפתח API',
    tabSecurity: 'ביומטריה',
    tabAccount: 'חשבון',
    tabUpdates: 'עדכונים',
    developerRoom: 'חדר מפתח',
  },
};

export function getTranslations(langCode: string): TranslationStrings {
  const override = TRANSLATIONS[langCode];
  if (!override) return EN;
  return { ...EN, ...override };
}

export function isRtlLanguage(langCode: string): boolean {
  const found = WORLD_LANGUAGES.find((l) => l.code === langCode);
  return Boolean(found?.rtl);
}
