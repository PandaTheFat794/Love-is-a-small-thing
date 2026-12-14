"use client";

import { useState } from "react";
import { Check, Copy, Link2, RefreshCw, UserPlus } from "lucide-react";
import { generateInviteCode, normalizeInviteCode } from "@/lib/domain/invite";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import {
  joinFirebaseCoupleWithMerge,
  refreshFirebaseInviteCode,
  type UserSpace,
} from "@/lib/firebase/pairing";
import { savePreviewInviteCode } from "@/lib/preview/store";

interface PairingCardProps {
  mode: "cloud" | "preview";
  space: UserSpace | null;
  partnerName: string;
  previewCode: string;
  onPreviewCodeChange: (code: string) => void;
  onRefreshSpace: () => Promise<void>;
}

export function PairingCard({
  mode,
  space,
  partnerName,
  previewCode,
  onPreviewCodeChange,
  onRefreshSpace,
}: PairingCardProps) {
  const [copied, setCopied] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const readOnly =
    mode === "cloud" && space
      ? isCoupleReadOnly(space.coupleStatus, space.unpairEffectiveAtMs)
      : false;
  const activeCode =
    mode === "cloud" ? space?.inviteCode || "Chưa có mã" : previewCode;

  const handleCopyCode = async () => {
    if (!activeCode || activeCode === "Chưa có mã") return;
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRefreshCode = async () => {
    if (readOnly || busy) return;
    setError(null);
    setStatusMsg(null);
    if (mode === "preview") {
      const next = generateInviteCode();
      savePreviewInviteCode(next);
      onPreviewCodeChange(next);
      setStatusMsg("Đã tạo mã mời mới.");
      return;
    }
    if (!space) return;
    setBusy(true);
    try {
      await refreshFirebaseInviteCode(space.uid);
      await onRefreshSpace();
      setStatusMsg("Đã làm mới mã mời dùng trong 72 giờ.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa tạo được mã mời mới."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || busy) return;
    setError(null);
    setStatusMsg(null);

    const normalized = normalizeInviteCode(joinCode);
    if (!normalized) {
      setError("Mã mời gồm đúng 8 ký tự chữ hoa và số.");
      return;
    }

    if (mode === "preview") {
      setError("Hãy đăng nhập để ghép đôi trên hai thiết bị thật.");
      return;
    }
    if (!space) return;

    setBusy(true);
    try {
      await joinFirebaseCoupleWithMerge(space.uid, normalized);
      setJoinCode("");
      await onRefreshSpace();
      setStatusMsg("Đã ghép đôi thành công!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa ghép đôi được bằng mã này."
      );
    } finally {
      setBusy(false);
    }
  };

  const statusText =
    mode === "preview"
      ? `Chế độ xem thử cùng ${partnerName}`
      : space?.coupleStatus === "solo"
        ? "Không gian một người · Sẵn sàng ghép đôi"
        : space?.coupleStatus === "archived"
          ? "Không gian đã lưu trữ (chỉ đọc)"
          : `Đang đồng bộ hai máy cùng ${partnerName}`;

  return (
    <section
      aria-label="Ghép đôi và mã mời"
      className="divide-y divide-border-hairline overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
    >
      <div className="space-y-2.5 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-accent" />
          <h2 className="text-base font-semibold text-ink-primary">
            Ghép đôi & Mã mời
          </h2>
        </div>
        <p className="text-xs text-ink-secondary">{statusText}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2.5">
          <span className="font-mono tabular-nums text-base font-semibold tracking-wider text-ink-primary">
            {activeCode}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border-hairline bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-sage" />
                  <span className="text-sage">Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Sao chép mã</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={readOnly || busy}
              onClick={() => void handleRefreshCode()}
              aria-label="Đổi mã mời mới"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {(!space || space.coupleStatus === "solo") && (
        <form onSubmit={(e) => void handleJoin(e)} className="space-y-2.5 p-4 sm:p-5">
          <label className="block text-xs font-semibold text-ink-primary">
            Nhập mã mời 8 ký tự từ người ấy
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={8}
              placeholder="VD: K7M4P9XQ"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="font-mono tabular-nums min-h-[42px] min-w-0 flex-1 rounded-full border border-border-hairline bg-surface-subtle/60 px-4 py-2 text-sm uppercase text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
            />
            <button
              type="submit"
              disabled={readOnly || busy}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(225,29,72,0.2)] hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
            >
              <UserPlus className="h-4 w-4" />
              <span>Ghép đôi</span>
            </button>
          </div>
        </form>
      )}

      {(statusMsg || error) && (
        <div className="p-4">
          {statusMsg && (
            <p role="status" className="text-xs font-semibold text-sage">
              {statusMsg}
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
