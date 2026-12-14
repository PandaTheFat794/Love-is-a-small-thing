"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { Heart, Mail, ShieldAlert } from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import {
  getFirebaseAuth,
  googleProvider,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";

type AuthMode = "signin" | "signup";

export function LoginForm({
  nextPath = "/",
  initialError,
}: {
  nextPath?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const { refreshSpace } = useSpace();
  const firebaseReady = isFirebaseConfigured();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const routeAfterAuth = useCallback(
    async (uid: string) => {
      await refreshSpace();
      const space = await getUserSpace(uid);
      if (!space) {
        router.push(`/onboarding?next=${encodeURIComponent(safeNext)}`);
      } else {
        router.push(safeNext);
      }
      router.refresh();
    },
    [refreshSpace, router, safeNext]
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!firebaseReady || !auth) return;
    let cancelled = false;
    void getRedirectResult(auth)
      .then((res) => {
        if (!cancelled && res?.user) {
          return routeAfterAuth(res.user.uid);
        }
        return undefined;
      })
      .catch((err) => {
        if (cancelled) return;
        const code = (err as { code?: string })?.code ?? "";
        if (code === "auth/operation-not-allowed") {
          setError(
            "Đăng nhập nhanh bằng Google hiện chưa sẵn sàng, bạn hãy đăng nhập bằng email nhé."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [firebaseReady, routeAfterAuth]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Vui lòng nhập địa chỉ email.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Địa chỉ email chưa đúng định dạng.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }

    const auth = getFirebaseAuth();
    if (!firebaseReady || !auth) {
      setError("Tính năng đăng nhập trực tuyến chưa được bật trong môi trường này.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        await routeAfterAuth(cred.user.uid);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await routeAfterAuth(cred.user.uid);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (code.includes("email-already-in-use")) {
        setError("Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.");
      } else if (
        code.includes("invalid-credential") ||
        code.includes("wrong-password") ||
        code.includes("user-not-found")
      ) {
        setError("Email hoặc mật khẩu chưa đúng.");
      } else {
        setError("Không thể đăng nhập lúc này. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    const auth = getFirebaseAuth();
    if (!firebaseReady || !auth) {
      setError("Tính năng đăng nhập trực tuyến chưa được bật trong môi trường này.");
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await routeAfterAuth(cred.user.uid);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code === "auth/operation-not-allowed") {
        setError(
          "Đăng nhập nhanh bằng Google hiện chưa sẵn sàng, bạn hãy đăng nhập bằng email nhé."
        );
      } else if (code === "auth/unauthorized-domain") {
        setError("Tên miền hiện tại chưa được cấp phép đăng nhập.");
      } else if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        setError("Bạn đã đóng cửa sổ đăng nhập Google.");
      } else {
        setError("Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 pt-4">
      <header className="flex flex-col items-center space-y-2.5 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-rail text-white">
          <Heart className="h-6 w-6 fill-current" />
        </div>
        <h1 className="font-sans text-[26px] font-semibold leading-tight text-ink-primary">
          {mode === "signin" ? "Đăng nhập" : "Tạo tài khoản mới"}
        </h1>
        <p className="max-w-xs text-sm leading-relaxed text-ink-secondary">
          Không gian riêng tư cho hai người. Bắt đầu từ một mình và ghép đôi bất cứ lúc nào.
        </p>
      </header>

      {!firebaseReady && (
        <div className="flex items-start gap-2.5 rounded-[14px] border border-border-strong bg-surface-card p-3.5 text-xs leading-relaxed text-ink-secondary">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div>
            Chế độ xem thử: máy chủ đăng nhập chưa được cấu hình trên môi trường này.
          </div>
        </div>
      )}

      <div className="surface-card space-y-4 rounded-[14px] p-5">
        <div className="grid grid-cols-2 rounded-[10px] bg-surface-subtle p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`min-h-[40px] rounded-[8px] transition-colors ${
              mode === "signin"
                ? "bg-surface-card font-semibold text-ink-primary"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`min-h-[40px] rounded-[8px] transition-colors ${
              mode === "signup"
                ? "bg-surface-card font-semibold text-ink-primary"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            Đăng ký
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleLogin()}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-border-strong bg-surface-card px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
        >
          <span>Tiếp tục với Google</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="h-px flex-1 bg-border-hairline" />
          <span>hoặc bằng Email</span>
          <span className="h-px flex-1 bg-border-hairline" />
        </div>

        <form noValidate onSubmit={handleEmailAuth} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-ink-secondary">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="ban@example.com"
              className="min-h-[44px] w-full rounded-[10px] border border-border-hairline bg-surface-card px-3.5 py-2 text-sm text-ink-primary outline-none transition-colors focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ink-secondary">
              Mật khẩu
            </span>
            <input
              type="password"
              maxLength={128}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Tối thiểu 6 ký tự"
              className="min-h-[44px] w-full rounded-[10px] border border-border-hairline bg-surface-card px-3.5 py-2 text-sm text-ink-primary outline-none transition-colors focus:border-accent"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-[10px] bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            <span>
              {loading
                ? "Đang xử lý..."
                : mode === "signin"
                  ? "Đăng nhập bằng Email"
                  : "Tạo tài khoản"}
            </span>
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-ink-muted">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center underline-offset-4 hover:text-accent hover:underline"
        >
          Quay lại trang chủ
        </Link>
      </p>
    </div>
  );
}
