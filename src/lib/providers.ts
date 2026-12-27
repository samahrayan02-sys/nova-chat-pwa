import type { ProviderId, ProviderPreset } from '../types';

export const PROVIDER_PRESETS: Record<ProviderId, ProviderPreset> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    keyPlaceholder: 'Connected automatically on server',
    baseUrl: '/api/gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    models: [
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Fast)' },
      { id: 'gemini-helium', label: 'Gemini Helium (Deep Reasoning)' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Reasoning)' },
    ],
    supportsImageGen: true,
    imageModel: 'gemini-3.1-flash-lite-image',
    docsUrl: 'https://aistudio.google.com/apikey',
    notes: 'Runs via your app server using the attached Gemini API key — ready for everyone.',
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    keyPlaceholder: 'sk-...',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o Mini (Fast)' },
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'o3-mini', label: 'o3-mini (Reasoning)' },
    ],
    supportsImageGen: true,
    imageModel: 'dall-e-3',
    docsUrl: 'https://platform.openai.com/api-keys',
    notes: 'Supports streaming chat and DALL·E 3 image generation.',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    keyPlaceholder: 'sk-or-v1-...',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    models: [
      { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'anthropic/claude-3.7-sonnet', label: 'Claude 3.7 Sonnet' },
      { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini' },
      { id: 'deepseek/deepseek-chat', label: 'DeepSeek V3' },
      { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B' },
    ],
    supportsImageGen: false,
    docsUrl: 'https://openrouter.ai/keys',
    notes: 'One key accesses Gemini, Claude, GPT, DeepSeek, and Llama.',
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    keyPlaceholder: 'gsk_...',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (Ultra Fast)' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
      { id: 'deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 70B' },
    ],
    supportsImageGen: false,
    docsUrl: 'https://console.groq.com/keys',
    notes: 'Ultra-low-latency streaming inference.',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    keyPlaceholder: 'sk-...',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat (V3)' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner (R1)' },
    ],
    supportsImageGen: false,
    docsUrl: 'https://platform.deepseek.com/api_keys',
    notes: 'Direct DeepSeek V3 and R1 reasoning models.',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    keyPlaceholder: '...',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    models: [
      { id: 'mistral-small-latest', label: 'Mistral Small' },
      { id: 'mistral-large-latest', label: 'Mistral Large' },
      { id: 'codestral-latest', label: 'Codestral' },
    ],
    supportsImageGen: false,
    docsUrl: 'https://console.mistral.ai/api-keys',
    notes: 'Fast multilingual and coding models.',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    keyPlaceholder: 'sk-ant-...',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    models: [
      { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku' },
    ],
    supportsImageGen: false,
    docsUrl: 'https://console.anthropic.com/settings/keys',
    notes: 'Uses direct browser access header with your local key.',
  },
  custom: {
    id: 'custom',
    name: 'Custom (OpenAI-Compatible)',
    keyPlaceholder: 'sk-...',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o-mini', label: 'Custom Model ID' },
    ],
    supportsImageGen: true,
    imageModel: 'dall-e-3',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    notes: 'Connect any CORS-enabled OpenAI-compatible base URL.',
  },
};

export const PROVIDER_LIST: ProviderPreset[] = Object.values(PROVIDER_PRESETS);

export const IMAGE_STYLES = [
  {
    id: 'anime',
    name: 'Anime',
    promptSuffix: ', vibrant high-detail modern Japanese anime illustration, clean crisp linework, expressive atmospheric lighting, studio anime aesthetic',
    previewUrl: '/src/assets/images/style_anime_preview_1798368899430.jpg',
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    promptSuffix: ', cinematic architectural photography, natural twilight depth, 35mm lens, subtle film grain, balanced dynamic range',
    previewUrl: '/src/assets/images/style_cinematic_preview_1798368901483.jpg',
  },
  {
    id: 'digital-art',
    name: 'Digital Art',
    promptSuffix: ', painterly digital concept art, rich textures, volumetric light rays, museum-grade composition',
    previewUrl: '/src/assets/images/style_digital_art_preview_1798368900960.jpg',
  },
  {
    id: 'isometric',
    name: '3D Isometric',
    promptSuffix: ', refined isometric 3D diorama render, matte tactile materials, soft studio rim lighting, clean minimalist proportions',
    previewUrl: '/src/assets/images/style_isometric_preview_1798368901366.jpg',
  },
] as const;

export const ASPECT_RATIOS = [
  { id: '1:1', label: 'Square (1:1)', openaiSize: '1024x1024' },
  { id: '16:9', label: 'Landscape (16:9)', openaiSize: '1792x1024' },
  { id: '9:16', label: 'Portrait (9:16)', openaiSize: '1024x1792' },
  { id: '4:3', label: 'Classic (4:3)', openaiSize: '1024x1024' },
  { id: '3:4', label: 'Vertical (3:4)', openaiSize: '1024x1024' },
] as const;
