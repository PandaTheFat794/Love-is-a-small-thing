"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, RotateCcw, ShieldAlert } from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import { getRemainingDays } from "@/lib/domain/safety";
import { cancelCoupleUnpair } from "@/lib/firebase/safety";
import {
  SAFETY_UPDATED_EVENT,
  clearPreviewSafetyState,
  loadPreviewSafetyState,
  savePreviewSafetyState,
} from "@/lib/preview/store";

export function UnpairStatusBanner() {
  const { mode, space, refreshSpace } = useSpace();
  const [previewTick, setPreviewTick] = useState(0);
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setPreviewTick((prev) => prev + 1);
    window.addEventListener(SAFETY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SAFETY_UPDATED_EVENT, sync);
  }, []);

  let status: "active" | "solo" | "unpair_pending" | "archived" = "active";
  let daysLeft = 0;
  let isArchiveExpired = false;

  if (mode === "cloud" && space) {
    status = space.coupleStatus;
    if (status === "unpair_pending") {
      daysLeft = getRemainingDays(
        space.unpairEffectiveAtMs ?? space.unpairEffectiveAt
      );
    } else if (status === "archived") {
      const target = space.archiveExpiresAtMs ?? space.archiveExpiresAt;
      daysLeft = getRemainingDays(target);
      isArchiveExpired = Boolean(target && daysLeft <= 0);
    }
  } else if (mode === "preview") {
    void previewTick;
    const preview = loadPreviewSafetyState();
    status = preview.status;
    if (preview.status === "unpair_pending") {
      daysLeft = getRemainingDays(
        preview.unpairEffectiveAtMs ?? preview.unpairEffectiveAt
      );
      if (daysLeft <= 0) {
        savePreviewSafetyState({
          status: "archived",
          unpairEffectiveAt: preview.unpairEffectiveAt,
          archiveExpiresAt: preview.archiveExpiresAt,
        });
        status = "archived";
      }
    } else if (preview.status === "archived") {
      const target = preview.archiveExpiresAtMs ?? preview.archiveExpiresAt;
      daysLeft = getRemainingDays(target);
      isArchiveExpired = Boolean(target && daysLeft <= 0);
    }
  }

  if (status !== "unpair_pending" && status !== "archived") {
    return null;
  }

  const handleCancelUnpair = async () => {
    setCanceling(true);
    setCancelError(null);
    try {
      if (mode === "cloud" && space) {
        await cancelCoupleUnpair(space.coupleId);
        await refreshSpace();
      } else {
        clearPreviewSafetyState();
      }
      window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Chưa hủy được yêu cầu tách."
      );
    } finally {
      setCanceling(false);
    }
  };

  if (status === "unpair_pending") {
    return (
      <div
        role="status"
        className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-ochre/30 bg-ochre-soft px-4 py-2.5 text-xs text-ochre"
      >
        <div className="flex min-w-0 items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <p className="font-medium leading-snug">
            Đang trong 7 ngày suy nghĩ lại · Còn {daysLeft} ngày
          </p>
        </div>
        {cancelError && (
          <p role="alert" className="w-full text-xs text-danger">
            {cancelError}
          </p>
        )}
        <button
          type="button"
          disabled={canceling}
          onClick={() => void handleCancelUnpair()}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[10px] bg-surface-card px-3 py-1 font-semibold text-ink-primary transition-colors hover:text-accent disabled:opacity-60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{canceling ? "Đang hủy..." : "Hủy tách"}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border-strong bg-surface-subtle px-4 py-2.5 text-xs text-ink-secondary"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Archive className="h-4 w-4 shrink-0 text-ink-primary" />
        <p className="font-medium leading-snug">
          {isArchiveExpired
            ? "Đã hết hạn lưu trữ 30 ngày — bạn có thể sao lưu và rời không gian cũ."
            : `Chế độ lưu trữ chỉ đọc · Còn ${daysLeft} ngày`}
        </p>
      </div>
      <Link
        href="/settings"
        className="inline-flex min-h-[36px] shrink-0 items-center rounded-[10px] bg-surface-card px-3 py-1 font-semibold text-accent-ink hover:underline"
      >
        {isArchiveExpired ? "Rời không gian đã lưu trữ" : "Sao lưu dữ liệu"}
      </Link>
    </div>
  );
}
