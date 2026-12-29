const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const DERIVED_BITS = 256;

export const MIN_PIN_LENGTH = 4;
export const MAX_PIN_LENGTH = 6;

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${MIN_PIN_LENGTH},${MAX_PIN_LENGTH}}$`).test(pin);
}

export function isValidPinLength(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_PIN_LENGTH &&
    value <= MAX_PIN_LENGTH
  );
}

export function sanitizePinInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, MAX_PIN_LENGTH);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const buffer = new ArrayBuffer(clean.length / 2);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < clean.length; i += 2) {
    view[i / 2] = Number.parseInt(clean.slice(i, i + 2), 16);
  }
  return view;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePinHash(pin: string, saltBytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_BITS
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function createPinCredentials(
  pin: string
): Promise<{ pinHash: string; pinSalt: string; pinLength: number }> {
  const saltBuffer = new ArrayBuffer(SALT_BYTES);
  const saltBytes = new Uint8Array(saltBuffer);
  window.crypto.getRandomValues(saltBytes);
  const pinHash = await derivePinHash(pin, saltBytes);
  return {
    pinHash,
    pinSalt: bytesToHex(saltBytes),
    pinLength: pin.length,
  };
}

export async function verifyPin(
  pin: string,
  expectedHash: string,
  saltHex: string
): Promise<boolean> {
  if (!isValidPin(pin) || !expectedHash || !saltHex) return false;
  try {
    const saltBytes = hexToBytes(saltHex);
    const derived = await derivePinHash(pin, saltBytes);
    return timingSafeEqual(derived, expectedHash);
  } catch {
    return false;
  }
}

export function hasPinConfigured(user: {
  pinLockEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
}): user is { pinLockEnabled: true; pinHash: string; pinSalt: string } {
  return Boolean(user.pinLockEnabled && user.pinHash && user.pinSalt);
}
