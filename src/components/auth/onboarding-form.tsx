"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { createSoloSpaceForUser } from "@/lib/firebase/pairing";

export function OnboardingForm({ nextPath = "/" }: { nextPath?: string }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [nickname, setNickname] = useState("");
  const [anniversaryDate, setAnniversaryDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError("Vui lòng nhập tên của bạn trước khi bắt đầu.");
      return;
    }
    setLoading(true);
    try {
      const auth = getFirebaseAuth();
      if (isFirebaseConfigured() && auth) {
        await auth.authStateReady();
        const user = auth.currentUser;
        if (!user) {
          router.push(`/login?next=${encodeURIComponent(safeNext)}`);
          return;
        }
        await createSoloSpaceForUser({
          uid: user.uid,
          email: user.email ?? "",
          displayName,
          nickname,
          anniversaryDate,
        });
        router.push(safeNext);
        router.refresh();
        return;
      }

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          nickname,
          anniversaryDate,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Không thể khởi tạo không gian.");
        return;
      }
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Không thể khởi tạo không gian. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="space-y-2 pt-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Khởi tạo không gian riêng</span>
        </div>
        <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink-primary">
          Chào bạn mới
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Điền nhanh vài thông tin để mở sổ tay và nhật ký ngay. Mã mời 8 ký tự
          sẽ được tạo sẵn để bạn gửi cho người ấy bất cứ lúc nào.
        </p>
      </header>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="paper-card rounded-[24px] p-5 space-y-4"
      >
        <label className="block space-y-1">
          <span className="text-xs font-medium text-ink-secondary">
            Tên của bạn *
          </span>
          <input
            type="text"
            maxLength={60}
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Ví dụ: Minh Quân"
            className="w-full rounded-2xl border border-paper-border bg-white px-3.5 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-ink-secondary">
            Biệt danh thân mật (tùy chọn)
          </span>
          <input
            type="text"
            maxLength={40}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Ví dụ: Gấu, Mèo..."
            className="w-full rounded-2xl border border-paper-border bg-white px-3.5 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-ink-secondary">
            Ngày bắt đầu bên nhau (tùy chọn)
          </span>
          <input
            type="date"
            value={anniversaryDate}
            onChange={(e) => setAnniversaryDate(e.target.value)}
            className="w-full rounded-2xl border border-paper-border bg-white px-3.5 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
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
          className="w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          {loading ? "Đang mở không gian..." : "Bắt đầu dùng ngay"}
        </button>
      </form>
    </div>
  );
}
