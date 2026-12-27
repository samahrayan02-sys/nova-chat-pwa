/**
 * Real WebAuthn platform biometric lock (Touch ID / Face ID / Windows Hello)
 * with graceful automatic detection and bypass if unsupported on the device.
 */

const BIOMETRIC_CRED_KEY = 'nova_chat_biometric_cred';
const BIOMETRIC_ENABLED_KEY = 'nova_chat_biometric_enabled';

function bytesToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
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

export async function isBiometricsAvailable(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return false;
  } catch {
    return false;
  }
}

export function isBiometricLockEnabled(): boolean {
  return localStorage.getItem(BIOMETRIC_ENABLED_KEY) === 'true';
}

export function disableBiometricLock(): void {
  localStorage.setItem(BIOMETRIC_ENABLED_KEY, 'false');
  localStorage.removeItem(BIOMETRIC_CRED_KEY);
}

export async function enrollBiometricLock(userName = 'Nova Chat User'): Promise<{
  ok: boolean;
  bypassed?: boolean;
  message: string;
}> {
  const available = await isBiometricsAvailable();
  if (!available) {
    return {
      ok: false,
      bypassed: true,
      message: 'Biometric authentication is not available on this device or browser. Lock has been safely bypassed.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Nova Chat' },
        user: {
          id: userId,
          name: userName,
          displayName: userName,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, message: 'Biometric enrollment was cancelled.' };
    }

    localStorage.setItem(BIOMETRIC_CRED_KEY, bytesToBase64(credential.rawId));
    localStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
    return { ok: true, message: 'Biometric lock enabled for Nova Chat.' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Biometrics blocked or unavailable.';
    if (msg.toLowerCase().includes('notallowed') || msg.toLowerCase().includes('permissions')) {
      return {
        ok: false,
        bypassed: true,
        message: 'This browser frame restricts biometric prompts. Biometric lock stays safely bypassed.',
      };
    }
    return { ok: false, message: msg };
  }
}

export async function verifyBiometricLock(): Promise<{
  ok: boolean;
  bypassed?: boolean;
  message: string;
}> {
  if (!isBiometricLockEnabled()) {
    return { ok: true, bypassed: true, message: 'Biometric lock disabled.' };
  }

  const available = await isBiometricsAvailable();
  const storedId = localStorage.getItem(BIOMETRIC_CRED_KEY);
  if (!available || !storedId) {
    // Graceful seamless bypass if device/sensor is no longer available
    return {
      ok: true,
      bypassed: true,
      message: 'Biometrics unavailable on this device — unlocked smoothly.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const credId = base64ToBytes(storedId);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            type: 'public-key',
            id: credId as unknown as BufferSource,
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return { ok: false, message: 'Verification cancelled.' };
    }
    return { ok: true, message: 'Verified.' };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'SecurityError' || name === 'NotSupportedError') {
      return {
        ok: true,
        bypassed: true,
        message: 'Biometrics restricted in this preview — unlocked smoothly.',
      };
    }
    return { ok: false, message: 'Biometric check failed or was cancelled. Try again.' };
  }
}
