export const PIN_STORAGE_KEY = "smallthing_pin_lock_v1";
export const PIN_SESSION_UNLOCKED_KEY = "smallthing_pin_unlocked_v1";
const PBKDF2_ITERATIONS = 100_000;

export interface StoredPinRecord {
  enabled: boolean;
  salt: string;
  hash: string;
  updatedAt: string;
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

async function derivePinHash(pin: string, saltBytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Trình duyệt không hỗ trợ WebCrypto để mã hóa mã PIN.");
  }

  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    "raw",
    encoder.encode(pin),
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
  const hash = await derivePinHash(pin, saltBytes);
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
  const saltBytes = hexToBytes(record.salt);
  const candidateHash = await derivePinHash(pin, saltBytes);
  return candidateHash === record.hash;
}

export function loadStoredPinRecord(): StoredPinRecord | null {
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

export function saveStoredPinRecord(record: StoredPinRecord) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredPinRecord() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PIN_STORAGE_KEY);
    window.sessionStorage.removeItem(PIN_SESSION_UNLOCKED_KEY);
  } catch {
    // Ignore storage errors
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

export function setPinSessionUnlocked(unlocked: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(PIN_SESSION_UNLOCKED_KEY, "1");
    } else {
      window.sessionStorage.removeItem(PIN_SESSION_UNLOCKED_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
