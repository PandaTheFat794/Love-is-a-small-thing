"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { HeartHandshake } from "lucide-react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { joinFirebaseCoupleWithMerge } from "@/lib/firebase/pairing";

export function InviteAcceptCard({ code }: { code: string }) {
  const router = useRouter();
  const firebaseReady = isFirebaseConfigured();
  const [uid, setUid] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(!firebaseReady);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const normalized = code.trim().toUpperCase();

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!firebaseReady || !auth) {
      setAuthChecked(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? null);
      setAuthChecked(true);
    });
    return () => unsub();
  }, [firebaseReady]);

  const handleJoin = async () => {
    setError(null);
    setLoading(true);
    try {
      if (firebaseReady) {
        if (!uid) {
          router.push(`/login?next=${encodeURIComponent(`/invite/${normalized}`)}`);
          return;
        }
        await joinFirebaseCoupleWithMerge(uid, normalized);
      } else {
        const res = await fetch("/api/couples/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteCode: normalized }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Không thể ghép đôi với mã này.");
          return;
        }
      }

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
    <div className="space-y-5 pt-2">
      <div className="paper-card rounded-[28px] p-6 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/12 text-accent">
          <HeartHandshake className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold text-ink-primary">
            Lời mời ghép đôi
          </h1>
          <p className="text-xs text-ink-muted">
            Mã mời có hiệu lực trong 72 giờ
          </p>
        </div>

        <p className="tabular-nums inline-block rounded-2xl border border-paper-border bg-paper-soft px-5 py-2.5 font-serif text-2xl font-semibold tracking-[0.2em] text-ink-primary">
          {normalized}
        </p>

        <p className="text-sm leading-relaxed text-ink-secondary">
          Nếu bạn đã ghi chú hoặc lưu kỷ niệm ở không gian 1 người, toàn bộ dữ
          liệu sẽ tự động gộp vào không gian chung khi xác nhận ghép đôi.
        </p>

        {error && (
          <p className="rounded-xl bg-accent/10 px-3 py-2 text-xs font-medium text-accent">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-xl bg-sage/12 px-3 py-2 text-xs font-medium text-sage">
            Ghép đôi thành công! Đang mở không gian chung...
          </p>
        )}

        {firebaseReady && authChecked && !uid ? (
          <Link
            href={`/login?next=${encodeURIComponent(`/invite/${normalized}`)}`}
            className="inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
          >
            Đăng nhập để ghép đôi
          </Link>
        ) : (
          <button
            type="button"
            disabled={loading || success || !authChecked}
            onClick={() => void handleJoin()}
            className="w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Đang ghép đôi..." : "Xác nhận ghép đôi"}
          </button>
        )}
      </div>
    </div>
  );
}
