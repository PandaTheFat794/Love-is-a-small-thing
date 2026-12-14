import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildDatePlanIcs } from "@/lib/domain/dates";
import {
  addRateLimitHeaders,
  createRateLimitResponse,
  rateLimit,
} from "@/lib/rate-limit";

const icsQuerySchema = z.object({
  id: z.string().trim().max(80).optional(),
  title: z.string().trim().min(1, "Thiếu tên buổi hẹn.").max(140),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày hẹn phải đúng định dạng YYYY-MM-DD."),
  time: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Giờ hẹn phải đúng định dạng HH:mm.")
    .optional(),
  location: z.string().trim().max(240).optional(),
  description: z.string().trim().max(1000).optional(),
});

const RATE_LIMIT_OPTIONS = { maxAttempts: 20, windowSec: 60, prefix: "ics" };

export async function GET(request: Request | NextRequest) {
  const rl = await rateLimit(request, RATE_LIMIT_OPTIONS);
  if (!rl.allowed) {
    return createRateLimitResponse(rl);
  }

  const { searchParams } = new URL(request.url);
  const parsed = icsQuerySchema.safeParse({
    id: searchParams.get("id") ?? undefined,
    title: searchParams.get("title") ?? "",
    date: searchParams.get("date") ?? "",
    time: searchParams.get("time") || undefined,
    location: searchParams.get("location") ?? undefined,
    description: searchParams.get("description") ?? undefined,
  });

  if (!parsed.success) {
    const res = NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Tham số lịch hẹn không hợp lệ.",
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

  const icsContent = buildDatePlanIcs(parsed.data);

  const res = new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="love-date-plan.ics"',
      "Cache-Control": "no-store",
    },
  });
  return addRateLimitHeaders(res, rl);
}
