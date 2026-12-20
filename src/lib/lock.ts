const LOCK_STORAGE = 'mybitacora.lock';
const LOCK_VERSION = 1;
// OWASP recommends 600,000 iterations for PBKDF2-HMAC-SHA256 (2023+).
// Existing locks keep working because the iteration count is stored per config.
const ITERATIONS = 600_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

export type LockType = 'pin' | 'password';

export interface LockConfig {
  version: number;
  type: LockType;
  salt: string;
  hash: string;
  iterations: number;
}

export type LockValidationError = 'pin' | 'password';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function getSubtle(): SubtleCrypto {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('webcrypto-unavailable');
  }
  return crypto.subtle;
}

async function deriveHash(
  secret: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<string> {
  const subtle = getSubtle();
  const key = await subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

function equalHashes(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function isLockConfig(value: unknown): value is LockConfig {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<LockConfig>;
  if (
    candidate.version !== LOCK_VERSION ||
    (candidate.type !== 'pin' && candidate.type !== 'password') ||
    typeof candidate.salt !== 'string' ||
    typeof candidate.hash !== 'string' ||
    typeof candidate.iterations !== 'number' ||
    !Number.isInteger(candidate.iterations) ||
    candidate.iterations < 10_000 ||
    candidate.iterations > 2_000_000
  ) {
    return false;
  }
  try {
    return (
      atob(candidate.salt).length === SALT_BYTES &&
      atob(candidate.hash).length === HASH_BYTES
    );
  } catch {
    return false;
  }
}

export function getLockConfig(): LockConfig | null {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isLockConfig(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isLockEnabled(): boolean {
  return getLockConfig() !== null;
}

export function validateLockSecret(type: LockType, secret: string): LockValidationError | null {
  if (type === 'pin') {
    return /^\d{4,8}$/.test(secret) ? null : 'pin';
  }
  return secret.length >= 6 && secret.length <= 128 ? null : 'password';
}

export async function setLock(type: LockType, secret: string): Promise<void> {
  getSubtle();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await deriveHash(secret, salt, ITERATIONS);
  const config: LockConfig = {
    version: LOCK_VERSION,
    type,
    salt: bytesToBase64(salt),
    hash,
    iterations: ITERATIONS,
  };
  localStorage.setItem(LOCK_STORAGE, JSON.stringify(config));
}

export async function verifyLock(secret: string): Promise<boolean> {
  const config = getLockConfig();
  if (!config) return true;
  const hash = await deriveHash(secret, base64ToBytes(config.salt), config.iterations);
  return equalHashes(hash, config.hash);
}

export function clearLock(): void {
  try {
    localStorage.removeItem(LOCK_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export function lockTypeLabelKey(
  type: LockType,
  capitalized = false,
): 'lockType.pin' | 'lockType.password' | 'lockType.passwordCap' {
  if (type === 'pin') return 'lockType.pin';
  return capitalized ? 'lockType.passwordCap' : 'lockType.password';
}
