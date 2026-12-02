import { NextResponse } from "next/server";
import { generateInviteCode, getInviteExpiryIso } from "@/lib/couples/invite";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "preview",
      inviteCode: generateInviteCode(),
      inviteExpiresAt: getInviteExpiryIso(),
    });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập lại." },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: membership } = await admin
    .from("couple_members")
    .select("couple_id, couples(status)")
    .eq("user_id", user.id)
    .is("left_at", null)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json(
      { error: "Bạn chưa hoàn tất bước khởi tạo không gian." },
      { status: 404 }
    );
  }

  const related = membership.couples as
    | { status: string }
    | { status: string }[]
    | null;
  const status = Array.isArray(related) ? related[0]?.status : related?.status;

  if (status !== "solo") {
    return NextResponse.json(
      { error: "Không gian đã ghép đôi rồi, không cần tạo mã mời mới." },
      { status: 409 }
    );
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const inviteCode = generateInviteCode();
    const inviteExpiresAt = getInviteExpiryIso();
    const { data, error } = await admin
      .from("couples")
      .update({
        invite_code: inviteCode,
        invite_expires_at: inviteExpiresAt,
      })
      .eq("id", membership.couple_id)
      .eq("status", "solo")
      .select("invite_code, invite_expires_at")
      .single();

    if (!error && data) {
      return NextResponse.json({
        mode: "supabase",
        inviteCode: data.invite_code,
        inviteExpiresAt: data.invite_expires_at,
      });
    }
  }

  return NextResponse.json(
    { error: "Không thể tạo mã mời mới lúc này." },
    { status: 500 }
  );
}
