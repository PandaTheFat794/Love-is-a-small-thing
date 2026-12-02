import { NextResponse } from "next/server";
import {
  checkJoinRateLimit,
  mapJoinCoupleError,
  normalizeInviteCode,
} from "@/lib/couples/invite";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: { inviteCode?: unknown };
  try {
    body = (await request.json()) as { inviteCode?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  const rawCode = typeof body.inviteCode === "string" ? body.inviteCode : "";
  const normalizedCode = normalizeInviteCode(rawCode);
  if (!normalizedCode) {
    return NextResponse.json(
      { error: "Mã mời phải gồm đúng 6 ký tự chữ hoặc số." },
      { status: 400 }
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "local";
  const clientIp = forwardedFor.split(",")[0]?.trim() || "local";

  if (!isSupabaseConfigured()) {
    const rate = checkJoinRateLimit(`preview:${clientIp}`);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Bạn thử quá nhiều lần. Vui lòng đợi ${rate.retryAfterSec} giây.`,
        },
        { status: 429 }
      );
    }

    return NextResponse.json({
      mode: "preview",
      coupleId: "preview-active-couple",
      inviteCode: normalizedCode,
    });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để ghép đôi." },
      { status: 401 }
    );
  }

  const rate = checkJoinRateLimit(`join:${user.id}:${clientIp}`);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn thử nhập mã quá nhanh. Vui lòng đợi ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  const { data: coupleId, error } = await supabase.rpc(
    "join_couple_with_merge",
    { p_invite_code: normalizedCode }
  );

  if (error || !coupleId) {
    const mapped = mapJoinCoupleError(error?.message ?? "");
    return NextResponse.json(
      { error: mapped.message, code: mapped.code },
      { status: mapped.status }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    coupleId,
  });
}
