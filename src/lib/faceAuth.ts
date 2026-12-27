/**
 * Local Developer Room Face Verification + Master Setup PIN vault.
 * Stores a salted SHA-256 PIN hash and normalized facial descriptor vector
 * (luminance + gradient features) strictly on the device in localStorage.
 */

const FACE_VAULT_KEY = 'nova_chat_dev_face_vault_v1';

export interface DeveloperFaceVault {
  version: 1;
  pinSaltHex: string;
  pinHashHex: string;
  descriptor: number[]; // normalized feature vector
  referenceThumb: string; // compact JPEG preview data URL
  enrolledAt: number;
  lastVerifiedAt: number | null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return bytesToHex(new Uint8Array(buf));
  }
  // Minimal deterministic fallback if crypto.subtle unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function loadFaceVault(): DeveloperFaceVault | null {
  try {
    const raw = localStorage.getItem(FACE_VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DeveloperFaceVault>;
    if (
      parsed.version !== 1 ||
      typeof parsed.pinSaltHex !== 'string' ||
      typeof parsed.pinHashHex !== 'string' ||
      !Array.isArray(parsed.descriptor) ||
      parsed.descriptor.length === 0
    ) {
      return null;
    }
    return {
      version: 1,
      pinSaltHex: parsed.pinSaltHex,
      pinHashHex: parsed.pinHashHex,
      descriptor: parsed.descriptor,
      referenceThumb: typeof parsed.referenceThumb === 'string' ? parsed.referenceThumb : '',
      enrolledAt: Number(parsed.enrolledAt) || Date.now(),
      lastVerifiedAt: parsed.lastVerifiedAt ? Number(parsed.lastVerifiedAt) : null,
    };
  } catch {
    return null;
  }
}

export function clearFaceVault(): void {
  localStorage.removeItem(FACE_VAULT_KEY);
}

export async function verifyMasterPin(pin: string): Promise<boolean> {
  const vault = loadFaceVault();
  if (!vault || !pin.trim()) return false;
  const computed = await sha256Hex(`${vault.pinSaltHex}:${pin.trim()}`);
  // Constant-length comparison
  if (computed.length !== vault.pinHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ vault.pinHashHex.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Extracts a lighting-normalized center-crop descriptor from a live video or image element.
 * Combines 24x24 z-scored grayscale intensity + horizontal/vertical edge gradients
 * for robust same-person matching across mild lighting shifts.
 */
export function extractFaceDescriptorFromVideo(video: HTMLVideoElement): {
  descriptor: number[];
  thumbDataUrl: string;
} {
  const vw = video.videoWidth || 320;
  const vh = video.videoHeight || 240;

  // Square center crop focusing on the face oval
  const cropSize = Math.floor(Math.min(vw, vh) * 0.72);
  const sx = Math.floor((vw - cropSize) / 2);
  const sy = Math.floor((vh - cropSize) / 2);

  // Compact thumbnail for preview inside Developer Room
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 160;
  thumbCanvas.height = 160;
  const tctx = thumbCanvas.getContext('2d');
  if (tctx) {
    // Mirror horizontally to match selfie view
    tctx.translate(160, 0);
    tctx.scale(-1, 1);
    tctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, 160, 160);
  }
  const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.75);

  // Feature extraction canvas (24x24)
  const grid = 24;
  const featCanvas = document.createElement('canvas');
  featCanvas.width = grid;
  featCanvas.height = grid;
  const fctx = featCanvas.getContext('2d', { willReadFrequently: true });
  if (!fctx) {
    return { descriptor: [], thumbDataUrl };
  }

  fctx.translate(grid, 0);
  fctx.scale(-1, 1);
  fctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, grid, grid);
  const imgData = fctx.getImageData(0, 0, grid, grid).data;

  const gray: number[] = new Array(grid * grid);
  let sum = 0;
  for (let i = 0; i < grid * grid; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    sum += lum;
  }

  const mean = sum / gray.length;
  let varianceSum = 0;
  for (let i = 0; i < gray.length; i++) {
    const d = gray[i] - mean;
    varianceSum += d * d;
  }
  const std = Math.sqrt(varianceSum / gray.length) || 1;

  // Normalized intensity (weighted 0.65)
  const descriptor: number[] = [];
  for (let i = 0; i < gray.length; i++) {
    descriptor.push(((gray[i] - mean) / std) * 0.65);
  }

  // Sobel-like local edge gradients (weighted 0.35) for structural features
  for (let y = 1; y < grid - 1; y += 2) {
    for (let x = 1; x < grid - 1; x += 2) {
      const idx = y * grid + x;
      const gx = (gray[idx + 1] - gray[idx - 1]) / std;
      const gy = (gray[idx + grid] - gray[idx - grid]) / std;
      descriptor.push(gx * 0.35, gy * 0.35);
    }
  }

  // L2 normalize entire descriptor
  let normSq = 0;
  for (let i = 0; i < descriptor.length; i++) normSq += descriptor[i] * descriptor[i];
  const norm = Math.sqrt(normSq) || 1;
  const normalized = descriptor.map((v) => Number((v / norm).toFixed(5)));

  return { descriptor: normalized, thumbDataUrl };
}

export function compareFaceDescriptors(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (!denom) return 0;
  // Map cosine similarity [-1, 1] -> [0, 1]
  return Math.max(0, Math.min(1, (dot / denom + 1) / 2));
}

export async function enrollDeveloperFace(params: {
  pin: string;
  descriptor: number[];
  thumbDataUrl: string;
}): Promise<DeveloperFaceVault> {
  const saltBytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(saltBytes);
  } else {
    for (let i = 0; i < 16; i++) saltBytes[i] = Math.floor(Math.random() * 256);
  }
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await sha256Hex(`${saltHex}:${params.pin.trim()}`);

  const vault: DeveloperFaceVault = {
    version: 1,
    pinSaltHex: saltHex,
    pinHashHex: hashHex,
    descriptor: params.descriptor,
    referenceThumb: params.thumbDataUrl,
    enrolledAt: Date.now(),
    lastVerifiedAt: Date.now(),
  };

  localStorage.setItem(FACE_VAULT_KEY, JSON.stringify(vault));
  return vault;
}

export function markFaceVerified(): void {
  const vault = loadFaceVault();
  if (!vault) return;
  vault.lastVerifiedAt = Date.now();
  localStorage.setItem(FACE_VAULT_KEY, JSON.stringify(vault));
}

export const FACE_MATCH_THRESHOLD = 0.80;
