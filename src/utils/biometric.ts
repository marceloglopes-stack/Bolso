const CHALLENGE_BYTES = 32;
const USER_HANDLE_BYTES = 16;
const CREDENTIAL_TIMEOUT_MS = 60_000;

export type BiometricResult =
  | { ok: true }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'mismatch' | 'error'; message: string };

export type BiometricEnrollResult =
  | { ok: true; credentialId: string }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'error'; message: string };

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  window.crypto.getRandomValues(bytes);
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const binary = window.atob(`${padded}${'='.repeat(padLength)}`);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function isPlatformBiometricAvailable(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return false;
  }
  if (
    typeof window.PublicKeyCredential === 'undefined' ||
    typeof navigator.credentials?.create !== 'function' ||
    typeof navigator.credentials?.get !== 'function' ||
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
  ) {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function hasBiometricConfigured(user: {
  pinLockEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
}): user is {
  pinLockEnabled: true;
  pinHash: string;
  pinSalt: string;
  biometricEnabled: true;
  biometricCredentialId: string;
} {
  return Boolean(
    user.pinLockEnabled &&
      user.pinHash &&
      user.pinSalt &&
      user.biometricEnabled &&
      user.biometricCredentialId
  );
}

function mapWebAuthnError(err: unknown): {
  reason: 'cancelled' | 'unavailable' | 'error';
  message: string;
} {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
      return {
        reason: 'cancelled',
        message: 'Verificação biométrica cancelada ou não concluída.',
      };
    }
    if (err.name === 'NotSupportedError' || err.name === 'SecurityError') {
      return {
        reason: 'unavailable',
        message: 'Biometria indisponível neste navegador ou ambiente.',
      };
    }
  }
  return {
    reason: 'error',
    message: 'Não foi possível usar a biometria neste dispositivo.',
  };
}

export async function enrollBiometricCredential(profileName: string): Promise<BiometricEnrollResult> {
  const available = await isPlatformBiometricAvailable();
  if (!available) {
    return {
      ok: false,
      reason: 'unavailable',
      message: 'Biometria indisponível neste dispositivo ou navegador.',
    };
  }

  const displayName = profileName.trim() || 'Uso pessoal';

  try {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(CHALLENGE_BYTES),
        rp: {
          name: 'Bolso',
        },
        user: {
          id: randomBytes(USER_HANDLE_BYTES),
          name: 'bolso-local',
          displayName,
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
        timeout: CREDENTIAL_TIMEOUT_MS,
        attestation: 'none',
      },
    });

    if (!(credential instanceof PublicKeyCredential) || credential.rawId.byteLength === 0) {
      return {
        ok: false,
        reason: 'error',
        message: 'Não foi possível registrar a biometria neste dispositivo.',
      };
    }

    const credentialId = bytesToBase64Url(new Uint8Array(credential.rawId));
    return { ok: true, credentialId };
  } catch (err) {
    const mapped = mapWebAuthnError(err);
    return { ok: false, ...mapped };
  }
}

export async function verifyBiometricCredential(
  expectedCredentialId: string
): Promise<BiometricResult> {
  const available = await isPlatformBiometricAvailable();
  if (!available) {
    return {
      ok: false,
      reason: 'unavailable',
      message: 'Biometria indisponível. Use seu PIN para desbloquear.',
    };
  }

  if (!expectedCredentialId) {
    return {
      ok: false,
      reason: 'mismatch',
      message: 'Biometria não configurada. Use seu PIN.',
    };
  }

  try {
    const rawExpectedId = base64UrlToBytes(expectedCredentialId);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(CHALLENGE_BYTES),
        allowCredentials: [
          {
            type: 'public-key',
            id: rawExpectedId,
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: CREDENTIAL_TIMEOUT_MS,
      },
    });

    if (!(assertion instanceof PublicKeyCredential)) {
      return {
        ok: false,
        reason: 'mismatch',
        message: 'Biometria não reconhecida. Use seu PIN.',
      };
    }

    const returnedId = bytesToBase64Url(new Uint8Array(assertion.rawId));
    if (!timingSafeEqual(returnedId, expectedCredentialId)) {
      return {
        ok: false,
        reason: 'mismatch',
        message: 'Credencial biométrica diferente da cadastrada. Use seu PIN.',
      };
    }

    return { ok: true };
  } catch (err) {
    const mapped = mapWebAuthnError(err);
    return { ok: false, ...mapped };
  }
}
