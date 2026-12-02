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
  supabaseConfigured?: boolean;
  nextPath?: string;
  initialError?: string;
}) {
  const router = useRouter();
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
      const space = await getUserSpace(uid);
      if (!space) {
        router.push(`/onboarding?next=${encodeURIComponent(safeNext)}`);
      } else {
        router.push(safeNext);
      }
      router.refresh();
    },
    [router, safeNext]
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
            "Đăng nhập Google chưa được bật trong Firebase Console (Authentication → Sign-in method → Google)."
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
      router.push(`/onboarding?next=${encodeURIComponent(safeNext)}`);
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await routeAfterAuth(cred.user.uid);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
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
      router.push(`/onboarding?next=${encodeURIComponent(safeNext)}`);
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
          "Đăng nhập Google chưa được bật trong Firebase Console (Authentication → Sign-in method → Google)."
        );
      } else if (code === "auth/unauthorized-domain") {
        setError(
          "Domain hiện tại chưa có trong Authorized domains của Firebase Auth."
        );
      } else if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        setError("Bạn đã đóng cửa sổ đăng nhập Google.");
      } else {
        setError(
          `Không thể đăng nhập Google${code ? ` (${code})` : ""}. Vui lòng thử lại.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="space-y-2 pt-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
          <Heart className="h-3.5 w-3.5 fill-accent" />
          <span>Không gian riêng của hai bạn</span>
        </div>
        <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink-primary">
          {mode === "signin" ? "Đăng nhập" : "Tạo tài khoản mới"}
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Bạn có thể dùng ngay một mình trước, rồi mời người ấy vào ghép đôi sau
          mà không mất dữ liệu.
        </p>
      </header>

      {!firebaseReady && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-paper-border-strong bg-white/80 p-3.5 text-xs leading-relaxed text-ink-secondary">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div>
            Chưa cấu hình Firebase trong{" "}
            <code className="rounded bg-paper-soft px-1 py-0.5">.env.local</code>
            .
          </div>
        </div>
      )}

      <div className="paper-card rounded-[24px] p-5 space-y-4">
        <div className="grid grid-cols-2 rounded-full bg-paper-soft p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`rounded-full py-2 transition-colors ${
              mode === "signin"
                ? "bg-white text-ink-primary shadow-sm"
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
            className={`rounded-full py-2 transition-colors ${
              mode === "signup"
                ? "bg-white text-ink-primary shadow-sm"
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
          className="flex w-full items-center justify-center gap-2 rounded-full border border-paper-border-strong bg-white px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
        >
          <span>Tiếp tục với Google</span>
        </button>

        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span className="h-px flex-1 bg-paper-border" />
          <span>hoặc bằng Email</span>
          <span className="h-px flex-1 bg-paper-border" />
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
              className="w-full rounded-2xl border border-paper-border bg-white px-3.5 py-2.5 text-sm text-ink-primary outline-none transition-colors focus:border-accent"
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
              className="w-full rounded-2xl border border-paper-border bg-white px-3.5 py-2.5 text-sm text-ink-primary outline-none transition-colors focus:border-accent"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-accent/10 px-3 py-2 text-xs font-medium text-accent"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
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
          className="underline-offset-4 hover:text-accent hover:underline"
        >
          Quay lại trang chủ
        </Link>
      </p>
    </div>
  );
}
