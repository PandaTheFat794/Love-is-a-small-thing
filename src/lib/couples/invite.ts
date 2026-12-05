import { z } from "zod";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_LENGTH = 8;
export const INVITE_EXPIRY_HOURS = 72;

export const inviteCodeSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .refine((val) => /^[A-Z0-9]{8}$/.test(val), {
    message: "Mã mời phải gồm đúng 8 ký tự chữ hoặc số.",
  });

export function normalizeInviteCode(raw: string): string | null {
  const parsed = inviteCodeSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Generates an unambiguous 8-character uppercase invite code.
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

/**
 * Upstash Redis rate limiter (serverless-compatible).
 * Uses Upstash REST API for distributed rate limiting across serverless invocations.
 */
export async function checkJoinRateLimit(
  key: string,
  options: { maxAttempts?: number; windowMs?: number } = {}
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const maxAttempts = options.maxAttempts ?? 5;
  const windowSec = Math.ceil((options.windowMs ?? 60_000) / 1000);

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  // If Upstash not configured, allow all (dev mode fallback)
  if (!redisUrl || !redisToken) {
    return { allowed: true, retryAfterSec: 0 };
  }

  const ratelimitKey = `ratelimit:${key}`;

  try {
    // Increment counter
    const incrRes = await fetch(`${redisUrl}/incr/${encodeURIComponent(ratelimitKey)}`, {
      headers: { Authorization: `Bearer ${redisToken}` },
    });
    const current = (await incrRes.json()) as number;

    // Set TTL on first request
    if (current === 1) {
      await fetch(`${redisUrl}/expire/${encodeURIComponent(ratelimitKey)}/${windowSec}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
      });
    }

    if (current > maxAttempts) {
      // Get TTL for retry-after
      const ttlRes = await fetch(`${redisUrl}/ttl/${encodeURIComponent(ratelimitKey)}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
      });
      const ttl = (await ttlRes.json()) as number;
      return { allowed: false, retryAfterSec: ttl > 0 ? ttl : windowSec };
    }

    return { allowed: true, retryAfterSec: 0 };
  } catch {
    // On Redis error, fail open (allow request) to avoid blocking legitimate traffic
    return { allowed: true, retryAfterSec: 0 };
  }
}

interface RateBucket {
  timestamps: number[];
}

interface GlobalRateBuckets {
  __rateBuckets?: Map<string, RateBucket>;
}

/**
 * Synchronous version for tests (uses in-memory Map).
 * Only used in test environment.
 */
export function checkJoinRateLimitSync(
  key: string,
  options: { maxAttempts?: number; windowMs?: number; nowMs?: number } = {}
): { allowed: boolean; retryAfterSec: number } {
  const maxAttempts = options.maxAttempts ?? 5;
  const windowMs = options.windowMs ?? 60_000;
  const nowMs = options.nowMs ?? Date.now();
  const cutoff = nowMs - windowMs;

  const globalBuckets = (globalThis as GlobalRateBuckets);
  if (!globalBuckets.__rateBuckets) {
    globalBuckets.__rateBuckets = new Map<string, RateBucket>();
  }
  const bucket = globalBuckets.__rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts: number) => ts > cutoff);

  if (bucket.timestamps.length >= maxAttempts) {
    const oldest = bucket.timestamps[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    globalBuckets.__rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(nowMs);
  globalBuckets.__rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetJoinRateLimitForTests() {
  const globalBuckets = (globalThis as GlobalRateBuckets);
  if (globalBuckets.__rateBuckets) {
    globalBuckets.__rateBuckets.clear();
  }
}
