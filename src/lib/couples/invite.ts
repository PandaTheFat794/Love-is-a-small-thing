import { z } from "zod";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_LENGTH = 6;
export const INVITE_EXPIRY_HOURS = 72;

export const inviteCodeSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .refine((val) => /^[A-Z0-9]{6}$/.test(val), {
    message: "Mã mời phải gồm đúng 6 ký tự chữ hoặc số.",
  });

export function normalizeInviteCode(raw: string): string | null {
  const parsed = inviteCodeSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Generates an unambiguous 6-character uppercase invite code.
 */
export function generateInviteCode(
  randomBytes: (size: number) => Uint8Array = (size) =>
    crypto.getRandomValues(new Uint8Array(size))
): string {
  const bytes = randomBytes(INVITE_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += INVITE_ALPHABET[bytes[i]! % INVITE_ALPHABET.length];
  }
  return code;
}

export function getInviteExpiryIso(now: Date = new Date()): string {
  return new Date(
    now.getTime() + INVITE_EXPIRY_HOURS * 60 * 60 * 1000
  ).toISOString();
}

export type JoinErrorCode =
  | "INVITE_NOT_FOUND_OR_EXPIRED"
  | "COUPLE_NOT_JOINABLE"
  | "COUPLE_FULL"
  | "ALREADY_IN_THIS_COUPLE"
  | "USER_ALREADY_PAIRED"
  | "UNAUTHENTICATED";

const JOIN_ERROR_MESSAGES: Record<JoinErrorCode, { status: number; message: string }> = {
  INVITE_NOT_FOUND_OR_EXPIRED: {
    status: 404,
    message: "Mã mời không tồn tại hoặc đã hết hạn sau 72 giờ.",
  },
  COUPLE_NOT_JOINABLE: {
    status: 409,
    message: "Không gian này hiện không thể ghép đôi.",
  },
  COUPLE_FULL: {
    status: 409,
    message: "Không gian này đã có đủ 2 người.",
  },
  ALREADY_IN_THIS_COUPLE: {
    status: 400,
    message: "Bạn đang ở sẵn trong không gian này rồi.",
  },
  USER_ALREADY_PAIRED: {
    status: 409,
    message: "Bạn đang ghép đôi với một người khác. Hãy tách không gian trước khi nhập mã mới.",
  },
  UNAUTHENTICATED: {
    status: 401,
    message: "Vui lòng đăng nhập để tiếp tục ghép đôi.",
  },
};

export function mapJoinCoupleError(rawMessage: string): {
  code: JoinErrorCode | "UNKNOWN";
  status: number;
  message: string;
} {
  for (const code of Object.keys(JOIN_ERROR_MESSAGES) as JoinErrorCode[]) {
    if (rawMessage.includes(code)) {
      return { code, ...JOIN_ERROR_MESSAGES[code] };
    }
  }
  return {
    code: "UNKNOWN",
    status: 500,
    message: "Không thể ghép đôi lúc này. Vui lòng thử lại sau.",
  };
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

/**
 * Simple sliding-window rate limiter to protect 6-char invite codes from brute-force attempts.
 */
export function checkJoinRateLimit(
  key: string,
  options: { maxAttempts?: number; windowMs?: number; nowMs?: number } = {}
): { allowed: boolean; retryAfterSec: number } {
  const maxAttempts = options.maxAttempts ?? 5;
  const windowMs = options.windowMs ?? 60_000;
  const nowMs = options.nowMs ?? Date.now();
  const cutoff = nowMs - windowMs;

  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= maxAttempts) {
    const oldest = bucket.timestamps[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(nowMs);
  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetJoinRateLimitForTests() {
  rateBuckets.clear();
}
