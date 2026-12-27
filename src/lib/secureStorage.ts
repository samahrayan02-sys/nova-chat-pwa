/**
 * Device-local AES-GCM 256-bit encryption for the single BYOK API key.
 * A non-extractable CryptoKey is stored inside IndexedDB so raw key bytes
 * are never exposed as plaintext inside localStorage or sent to any server.
 */

const DB_NAME = 'nova_chat_vault_v1';
const STORE_NAME = 'keys';
const MASTER_KEY_ID = 'device_aes_key';
const CIPHER_STORAGE_KEY = 'nova_chat_encrypted_api_key';

interface EncryptedPayload {
  v: 1;
  iv: string; // base64
  ct: string; // base64
  updatedAt: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function openKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB unavailable'));
  });
}

async function getOrCreateDeviceKey(): Promise<CryptoKey> {
  const db = await openKeyDb();
  const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(MASTER_KEY_ID);
    req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
    req.onerror = () => reject(req.error);
  });

  if (existing) {
    db.close();
    return existing;
  }

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable
    ['encrypt', 'decrypt'],
  );

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).put(key, MASTER_KEY_ID);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  db.close();
  return key;
}

export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export async function saveEncryptedApiKey(plainKey: string): Promise<string> {
  const trimmed = plainKey.trim();
  if (!trimmed) {
    clearEncryptedApiKey();
    return '';
  }

  if (typeof crypto !== 'undefined' && crypto.subtle && typeof indexedDB !== 'undefined') {
    try {
      const deviceKey = await getOrCreateDeviceKey();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(trimmed);
      const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        deviceKey,
        encoded as unknown as BufferSource,
      );
      const payload: EncryptedPayload = {
        v: 1,
        iv: bytesToBase64(iv),
        ct: bytesToBase64(new Uint8Array(ciphertext)),
        updatedAt: Date.now(),
      };
      localStorage.setItem(CIPHER_STORAGE_KEY, JSON.stringify(payload));
      return maskApiKey(trimmed);
    } catch {
      // Fallback obfuscation only if WebCrypto/IndexedDB is blocked in private mode
    }
  }

  // Fallback for restricted environments without IndexedDB
  const fallbackBytes = new TextEncoder().encode(trimmed);
  localStorage.setItem(
    CIPHER_STORAGE_KEY,
    JSON.stringify({ v: 0, iv: '', ct: bytesToBase64(fallbackBytes), updatedAt: Date.now() }),
  );
  return maskApiKey(trimmed);
}

export async function loadEncryptedApiKey(): Promise<string> {
  try {
    const raw = localStorage.getItem(CIPHER_STORAGE_KEY);
    if (!raw) return '';
    const payload = JSON.parse(raw) as EncryptedPayload | { v: 0; ct: string };

    if (payload.v === 0) {
      return new TextDecoder().decode(base64ToBytes(payload.ct));
    }

    if (payload.v === 1 && typeof crypto !== 'undefined' && crypto.subtle && typeof indexedDB !== 'undefined') {
      const deviceKey = await getOrCreateDeviceKey();
      const iv = base64ToBytes(payload.iv);
      const ct = base64ToBytes(payload.ct);
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        deviceKey,
        ct as unknown as BufferSource,
      );
      return new TextDecoder().decode(decrypted);
    }
  } catch {
    return '';
  }
  return '';
}

export function clearEncryptedApiKey(): void {
  localStorage.removeItem(CIPHER_STORAGE_KEY);
}

export function hasStoredApiKey(): boolean {
  return Boolean(localStorage.getItem(CIPHER_STORAGE_KEY));
}
