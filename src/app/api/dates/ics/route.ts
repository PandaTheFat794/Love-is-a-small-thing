import { NextResponse } from "next/server";
import { z } from "zod";
import { buildDatePlanIcs } from "@/lib/date-planner/ics";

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

export async function GET(request: Request) {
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Tham số lịch hẹn không hợp lệ." },
      { status: 400 }
    );
  }

  const icsContent = buildDatePlanIcs(parsed.data);

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="love-date-plan.ics"',
      "Cache-Control": "no-store",
    },
  });
}
