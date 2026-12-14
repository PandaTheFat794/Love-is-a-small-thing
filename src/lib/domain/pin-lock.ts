export const PIN_STORAGE_KEY = "smallthing_pin_lock_v1";
export const PIN_SESSION_UNLOCKED_KEY = "smallthing_pin_unlocked_v1";
export const PIN_LOCKOUT_STORAGE_KEY = "smallthing_pin_lockout_v2";
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 30_000;
const PBKDF2_ITERATIONS = 100_000;

export interface StoredPinRecord {
  enabled: boolean;
  salt: string;
  hash: string;
  updatedAt: string;
}

export interface PinLockoutRecord {
  failedAttempts: number;
  lockedUntilMs: number;
}

export interface PinLockoutState {
  failedAttempts: number;
  isLocked: boolean;
  remainingSec: number;
  lockedUntilMs: number;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function hashPin(
  pin: string,
  saltBytes: Uint8Array
): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Trình duyệt không hỗ trợ WebCrypto để mã hóa mã PIN.");
  }

  const keyMaterial = await subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(bits));
}

export async function createPinRecord(pin: string): Promise<StoredPinRecord> {
  if (!isValidPinFormat(pin)) {
    throw new Error("Mã PIN phải gồm đúng 4 chữ số.");
  }
  const saltBytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(pin, saltBytes);
  return {
    enabled: true,
    salt: bytesToHex(saltBytes),
    hash,
    updatedAt: new Date().toISOString(),
  };
}

export async function verifyPin(
  pin: string,
  record: StoredPinRecord
): Promise<boolean> {
  if (!isValidPinFormat(pin) || !record.enabled) {
    return false;
  }
  const candidateHash = await hashPin(pin, hexToBytes(record.salt));
  return candidateHash === record.hash;
}

export function loadPinRecord(): StoredPinRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPinRecord>;
    if (
      typeof parsed.enabled !== "boolean" ||
      typeof parsed.salt !== "string" ||
      typeof parsed.hash !== "string"
    ) {
      return null;
    }
    return {
      enabled: parsed.enabled,
      salt: parsed.salt,
      hash: parsed.hash,
      updatedAt: parsed.updatedAt ?? "",
    };
  } catch {
    return null;
  }
}

export function savePinRecord(record: StoredPinRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage quota unavailable in restricted contexts
  }
}

export function clearStoredPinRecord(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PIN_STORAGE_KEY);
    window.localStorage.removeItem(PIN_LOCKOUT_STORAGE_KEY);
    window.sessionStorage.removeItem(PIN_SESSION_UNLOCKED_KEY);
  } catch {
    // Storage unavailable
  }
}

export function isPinSessionUnlocked(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(PIN_SESSION_UNLOCKED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setPinSessionUnlocked(unlocked: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(PIN_SESSION_UNLOCKED_KEY, "1");
    } else {
      window.sessionStorage.removeItem(PIN_SESSION_UNLOCKED_KEY);
    }
  } catch {
    // Storage unavailable
  }
}

function readLockoutRecord(): PinLockoutRecord {
  if (typeof window === "undefined") {
    return { failedAttempts: 0, lockedUntilMs: 0 };
  }
  try {
    const raw = window.localStorage.getItem(PIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw) as Partial<PinLockoutRecord>;
    return {
      failedAttempts:
        typeof parsed.failedAttempts === "number" ? parsed.failedAttempts : 0,
      lockedUntilMs:
        typeof parsed.lockedUntilMs === "number" ? parsed.lockedUntilMs : 0,
    };
  } catch {
    return { failedAttempts: 0, lockedUntilMs: 0 };
  }
}

function writeLockoutRecord(record: PinLockoutRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PIN_LOCKOUT_STORAGE_KEY,
      JSON.stringify(record)
    );
  } catch {
    // Storage unavailable
  }
}

export function getPinLockoutState(nowMs: number = Date.now()): PinLockoutState {
  const record = readLockoutRecord();
  if (record.lockedUntilMs > nowMs) {
    return {
      failedAttempts: record.failedAttempts,
      isLocked: true,
      remainingSec: Math.ceil((record.lockedUntilMs - nowMs) / 1000),
      lockedUntilMs: record.lockedUntilMs,
    };
  }
  if (record.lockedUntilMs > 0 && record.lockedUntilMs <= nowMs) {
    writeLockoutRecord({ failedAttempts: 0, lockedUntilMs: 0 });
    return {
      failedAttempts: 0,
      isLocked: false,
      remainingSec: 0,
      lockedUntilMs: 0,
    };
  }
  return {
    failedAttempts: record.failedAttempts,
    isLocked: false,
    remainingSec: 0,
    lockedUntilMs: 0,
  };
}

export function recordPinFailure(nowMs: number = Date.now()): PinLockoutState {
  const current = getPinLockoutState(nowMs);
  if (current.isLocked) {
    return current;
  }
  const nextFailures = current.failedAttempts + 1;
  const lockedUntilMs =
    nextFailures >= MAX_PIN_ATTEMPTS ? nowMs + PIN_LOCKOUT_MS : 0;
  writeLockoutRecord({
    failedAttempts: nextFailures,
    lockedUntilMs,
  });
  return getPinLockoutState(nowMs);
}

export function resetPinFailures(): void {
  writeLockoutRecord({ failedAttempts: 0, lockedUntilMs: 0 });
}
