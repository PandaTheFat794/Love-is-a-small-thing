import { LoginForm } from "@/components/auth/login-form";
import { isSupabaseConfigured } from "@/lib/env";

const ERROR_TEXT: Record<string, string> = {
  missing_code: "Thiếu mã xác thực đăng nhập. Vui lòng thử lại.",
  auth_failed: "Đăng nhập không thành công. Vui lòng thử lại.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const initialError = params.error ? ERROR_TEXT[params.error] : undefined;

  return (
    <LoginForm
      supabaseConfigured={isSupabaseConfigured()}
      nextPath={params.next ?? "/"}
      initialError={initialError}
    />
  );
}
