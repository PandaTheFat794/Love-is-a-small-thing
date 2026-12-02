import { NextResponse } from "next/server";
import { z } from "zod";
import { generateInviteCode, getInviteExpiryIso } from "@/lib/couples/invite";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const onboardingSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên hiển thị.")
    .max(60, "Tên hiển thị tối đa 60 ký tự."),
  nickname: z.string().trim().max(40, "Biệt danh tối đa 40 ký tự.").default(""),
  anniversaryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày kỷ niệm phải theo định dạng YYYY-MM-DD.")
    .optional()
    .or(z.literal("")),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "preview",
      coupleId: "preview-solo-couple",
      inviteCode: "LOVE7A",
    });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { displayName, nickname, anniversaryDate } = parsed.data;

  // Always upsert user's own profile
  const { error: profileError } = await admin.from("users_profile").upsert({
    id: user.id,
    display_name: displayName,
    nickname,
  });

  if (profileError) {
    return NextResponse.json(
      { error: "Không thể lưu hồ sơ cá nhân. Vui lòng thử lại." },
      { status: 500 }
    );
  }

  // Idempotent: if user already belongs to an active/solo couple, return it
  const { data: existingMembership } = await admin
    .from("couple_members")
    .select("couple_id, couples(invite_code)")
    .eq("user_id", user.id)
    .is("left_at", null)
    .maybeSingle();

  if (existingMembership) {
    const related = existingMembership.couples as
      | { invite_code: string | null }
      | { invite_code: string | null }[]
      | null;
    const inviteCode = Array.isArray(related)
      ? related[0]?.invite_code ?? null
      : related?.invite_code ?? null;

    return NextResponse.json({
      mode: "supabase",
      coupleId: existingMembership.couple_id,
      inviteCode,
    });
  }

  // Retry invite_code generation up to 5 times in case of unique collision
  let createdCouple: { id: string; invite_code: string | null } | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidateCode = generateInviteCode();
    const { data, error } = await admin
      .from("couples")
      .insert({
        name: displayName,
        anniversary_date: anniversaryDate || null,
        invite_code: candidateCode,
        invite_expires_at: getInviteExpiryIso(),
        status: "solo",
      })
      .select("id, invite_code")
      .single();

    if (!error && data) {
      createdCouple = data;
      break;
    }
  }

  if (!createdCouple) {
    return NextResponse.json(
      { error: "Không thể khởi tạo không gian riêng lúc này." },
      { status: 500 }
    );
  }

  const { error: memberError } = await admin.from("couple_members").insert({
    couple_id: createdCouple.id,
    user_id: user.id,
    role: "owner",
  });

  if (memberError) {
    await admin.from("couples").delete().eq("id", createdCouple.id);
    return NextResponse.json(
      { error: "Không thể gắn quyền sở hữu không gian." },
      { status: 500 }
    );
  }

  await admin.from("personal_handbooks").upsert(
    {
      couple_id: createdCouple.id,
      user_id: user.id,
    },
    { onConflict: "couple_id,user_id" }
  );

  return NextResponse.json({
    mode: "supabase",
    coupleId: createdCouple.id,
    inviteCode: createdCouple.invite_code,
  });
}
