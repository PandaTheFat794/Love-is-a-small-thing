import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchDateWeather } from "@/lib/date-planner/weather";

const querySchema = z.object({
  city: z.string().trim().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.safeParse({
    city: searchParams.get("city") ?? "",
    date: searchParams.get("date") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Thiếu hoặc sai tham số city / date (định dạng YYYY-MM-DD).",
      },
      { status: 400 }
    );
  }

  const forecast = await fetchDateWeather(parsed.data);
  return NextResponse.json(forecast, { status: 200 });
}
