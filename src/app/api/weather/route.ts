import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchDateWeather } from "@/lib/domain/dates";
import {
  addRateLimitHeaders,
  createRateLimitResponse,
  rateLimit,
} from "@/lib/rate-limit";

const querySchema = z.object({
  city: z.string().trim().min(1, "Vui lòng chọn thành phố.").max(80),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày hẹn phải đúng định dạng YYYY-MM-DD."),
});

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
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ??
            "Thiếu hoặc sai tham số thành phố và ngày hẹn.",
          details: parsed.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 400 }
    );
    return addRateLimitHeaders(res, rl);
  }

  try {
    const forecast = await fetchDateWeather(parsed.data);
    const res = NextResponse.json(forecast, { status: 200 });
    return addRateLimitHeaders(res, rl);
  } catch {
    const res = NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Không thể tra cứu thời tiết lúc này. Vui lòng thử lại sau.",
        },
      },
      { status: 500 }
    );
    return addRateLimitHeaders(res, rl);
  }
}
