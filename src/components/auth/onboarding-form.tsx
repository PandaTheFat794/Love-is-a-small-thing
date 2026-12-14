"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { createSoloSpaceForUser } from "@/lib/firebase/pairing";

export function OnboardingForm({ nextPath = "/" }: { nextPath?: string }) {
  const router = useRouter();
  const { refreshSpace } = useSpace();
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
      if (!isFirebaseConfigured() || !auth) {
        setError("Cần kết nối tài khoản trực tuyến để tạo không gian thật.");
        return;
      }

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
      await refreshSpace();
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể khởi tạo không gian. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 pt-4">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-ink">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Khởi tạo không gian riêng</span>
        </div>
        <h1 className="font-sans text-[28px] font-semibold leading-tight text-ink-primary">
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
        className="surface-card space-y-4 rounded-[14px] p-5"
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
            className="min-h-[44px] w-full rounded-[10px] border border-border-hairline bg-surface-card px-3.5 py-2 text-sm text-ink-primary outline-none focus:border-accent"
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
            className="min-h-[44px] w-full rounded-[10px] border border-border-hairline bg-surface-card px-3.5 py-2 text-sm text-ink-primary outline-none focus:border-accent"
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
            className="min-h-[44px] w-full rounded-[10px] border border-border-hairline bg-surface-card px-3.5 py-2 text-sm text-ink-primary outline-none focus:border-accent"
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
          className="min-h-[44px] w-full rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {loading ? "Đang mở không gian..." : "Bắt đầu dùng ngay"}
        </button>
      </form>
    </div>
  );
}
