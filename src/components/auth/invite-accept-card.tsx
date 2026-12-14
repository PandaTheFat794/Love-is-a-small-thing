"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import { joinFirebaseCoupleWithMerge } from "@/lib/firebase/pairing";

export function InviteAcceptCard({ code }: { code: string }) {
  const router = useRouter();
  const { mode, authUser, refreshSpace } = useSpace();
  const firebaseReady = isFirebaseConfigured();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const normalized = code.trim().toUpperCase();

  const handleJoin = async () => {
    setError(null);
    if (!firebaseReady || !authUser) {
      router.push(`/login?next=${encodeURIComponent(`/invite/${normalized}`)}`);
      return;
    }

    setLoading(true);
    try {
      await joinFirebaseCoupleWithMerge(authUser.uid, normalized);
      await refreshSpace();
      setSuccess(true);
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể ghép đôi với mã này."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 pt-4">
      <div className="surface-card space-y-4 rounded-[14px] p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <HeartHandshake className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-sans text-2xl font-semibold text-ink-primary">
            Lời mời ghép đôi
          </h1>
          <p className="text-xs text-ink-muted">
            Mã mời có hiệu lực trong 72 giờ
          </p>
        </div>

        <p className="font-mono tabular-nums inline-block rounded-[10px] border border-border-hairline bg-surface-subtle px-5 py-2.5 text-2xl font-semibold tracking-[0.2em] text-ink-primary">
          {normalized}
        </p>

        <p className="text-sm leading-relaxed text-ink-secondary">
          Nếu bạn đã ghi chú hoặc lưu kỷ niệm ở không gian một người, toàn bộ dữ
          liệu sẽ tự động gộp vào không gian chung khi xác nhận ghép đôi.
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-[10px] bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
          >
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-[10px] bg-sage-soft px-3 py-2 text-xs font-medium text-sage">
            Ghép đôi thành công! Đang mở không gian chung...
          </p>
        )}

        {firebaseReady && mode === "preview" ? (
          <Link
            href={`/login?next=${encodeURIComponent(`/invite/${normalized}`)}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Đăng nhập để ghép đôi
          </Link>
        ) : (
          <button
            type="button"
            disabled={loading || success || mode === "loading"}
            onClick={() => void handleJoin()}
            className="min-h-[44px] w-full rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading ? "Đang ghép đôi..." : "Xác nhận ghép đôi"}
          </button>
        )}
      </div>
    </div>
  );
}
