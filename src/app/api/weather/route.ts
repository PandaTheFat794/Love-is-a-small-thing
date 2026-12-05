import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchDateWeather } from "@/lib/date-planner/weather";
import { rateLimit, addRateLimitHeaders, createRateLimitResponse } from "@/lib/rate-limit";

const querySchema = z.object({
  city: z.string().trim().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// 10 requests per minute per IP
const RATE_LIMIT_OPTIONS = { maxAttempts: 10, windowSec: 60, prefix: "weather" };

export async function GET(request: Request | NextRequest) {
  const rl = await rateLimit(request, RATE_LIMIT_OPTIONS);
  if (!rl.allowed) {
    return createRateLimitResponse(rl);
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    city: searchParams.get("city") ?? "",
    date: searchParams.get("date") ?? "",
  });

  if (!parsed.success) {
    const res = NextResponse.json(
      {
        error:
          "Thiếu hoặc sai tham số city / date (định dạng YYYY-MM-DD).",
      },
      { status: 400 }
    );
    return addRateLimitHeaders(res, rl);
  }

  const forecast = await fetchDateWeather(parsed.data);
  const res = NextResponse.json(forecast, { status: 200 });
  return addRateLimitHeaders(res, rl);
}
