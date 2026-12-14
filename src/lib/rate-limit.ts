import { NextRequest, NextResponse } from "next/server";

interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  limit: number;
  remaining: number;
  resetSec: number;
}

function getClientIp(req: Request | NextRequest): string {
  const forwardedFor = req.headers.get("x-forwarded-for") ?? "local";
  return forwardedFor.split(",")[0]?.trim() ?? "local";
}

/**
 * Upstash Redis rate limiter for API routes (serverless-compatible).
 */
export async function rateLimit(
  req: Request | NextRequest,
  options: { maxAttempts: number; windowSec: number; prefix?: string }
): Promise<RateLimitResult> {
  const maxAttempts = options.maxAttempts;
  const windowSec = options.windowSec;
  const prefix = options.prefix ?? "api";

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return {
      allowed: true,
      retryAfterSec: 0,
      limit: maxAttempts,
      remaining: maxAttempts,
      resetSec: windowSec,
    };
  }

  const clientIp = getClientIp(req);
  const ratelimitKey = `ratelimit:${prefix}:${clientIp}`;

  try {
    const incrRes = await fetch(
      `${redisUrl}/incr/${encodeURIComponent(ratelimitKey)}`,
      { headers: { Authorization: `Bearer ${redisToken}` } }
    );
    const current = (await incrRes.json()) as number;

    if (current === 1) {
      await fetch(
        `${redisUrl}/expire/${encodeURIComponent(ratelimitKey)}/${windowSec}`,
        { headers: { Authorization: `Bearer ${redisToken}` } }
      );
    }

    const remaining = Math.max(0, maxAttempts - current);
    const allowed = current <= maxAttempts;

    const ttlRes = await fetch(
      `${redisUrl}/ttl/${encodeURIComponent(ratelimitKey)}`,
      { headers: { Authorization: `Bearer ${redisToken}` } }
    );
    const ttl = (await ttlRes.json()) as number;
    const resetSec = ttl > 0 ? ttl : windowSec;
    const retryAfterSec = allowed ? 0 : resetSec;

    return { allowed, retryAfterSec, limit: maxAttempts, remaining, resetSec };
  } catch {
    return {
      allowed: true,
      retryAfterSec: 0,
      limit: maxAttempts,
      remaining: maxAttempts,
      resetSec: windowSec,
    };
  }
}

export function addRateLimitHeaders(
  res: NextResponse,
  result: RateLimitResult
): NextResponse {
  res.headers.set("X-RateLimit-Limit", result.limit.toString());
  res.headers.set("X-RateLimit-Remaining", result.remaining.toString());
  res.headers.set("X-RateLimit-Reset", result.resetSec.toString());
  if (!result.allowed && result.retryAfterSec > 0) {
    res.headers.set("Retry-After", result.retryAfterSec.toString());
  }
  return res;
}

export function createRateLimitResponse(result: RateLimitResult): NextResponse {
  const res = NextResponse.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: `Bạn thao tác hơi nhanh, vui lòng thử lại sau ${result.retryAfterSec} giây.`,
      },
    },
    { status: 429 }
  );
  return addRateLimitHeaders(res, result);
}
