"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Check,
  Flame,
  Heart,
  MessageCircleHeart,
  RotateCcw,
} from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  STREAK_MILESTONES,
  getStreakSummary,
  toLocalDateKey,
  type CoupleStreakState,
  type StreakSummary,
} from "@/lib/domain/streak";
import { sendCoupleMessage } from "@/lib/firebase/chat";
import {
  recordCloudStreakActivity,
  restoreCloudBrokenStreak,
} from "@/lib/firebase/space-sync";
import {
  PREVIEW_UPDATED_EVENT,
  incrementPreviewMissYou,
  loadPreviewStreak,
  recordPreviewStreakActivity,
  restorePreviewStreak,
} from "@/lib/preview/store";

function createZeroStreakState(): CoupleStreakState {
  const todayKey = toLocalDateKey(new Date());
  return {
    streakDays: 0,
    bestStreak: 0,
    lastActiveDate: todayKey,
    myInteractedDate: null,
    partnerInteractedDate: null,
    restoreUsedMonth: null,
  };
}

export function useCoupleStreak(
  cloudStreak?: CoupleStreakState | null
): StreakSummary {
  const { mode } = useSpace();
  const [previewSummary, setPreviewSummary] = useState<StreakSummary>(() =>
    getStreakSummary(createZeroStreakState())
  );

  useEffect(() => {
    if (mode !== "preview") return;
    const sync = () => setPreviewSummary(getStreakSummary(loadPreviewStreak()));
    sync();
    window.addEventListener(PREVIEW_UPDATED_EVENT, sync);
    return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, sync);
  }, [mode]);

  if (mode === "preview") {
    return previewSummary;
  }
  return getStreakSummary(cloudStreak ?? createZeroStreakState());
}

export function StreakBadge({
  days,
  isActiveToday,
  isBroken,
  onClick,
  compact = false,
}: {
  days: number;
  isActiveToday: boolean;
  isBroken?: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const toneClass = isBroken
    ? "border-border-hairline bg-surface-subtle text-ink-muted"
    : isActiveToday
      ? "border-ochre/30 bg-ochre-soft text-ochre"
      : "border-border-strong bg-surface-card text-ink-secondary hover:border-ochre/40";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Chuỗi giữ lửa ${days} ngày`}
      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border font-semibold transition-colors active:scale-95 ${toneClass} ${
        compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-xs"
      }`}
    >
      <Flame
        className={`h-3.5 w-3.5 shrink-0 ${
          isActiveToday && !isBroken ? "fill-current" : ""
        }`}
        strokeWidth={1.9}
      />
      <span className="font-mono tabular-nums">
        {compact ? days : `${days} ngày`}
      </span>
    </button>
  );
}

export function StreakDetailSheet({
  open,
  onClose,
  partnerName = "Người ấy",
  cloudStreak,
  coupleId,
  authUid,
  readOnly = false,
}: {
  open: boolean;
  onClose: () => void;
  partnerName?: string;
  cloudStreak?: CoupleStreakState | null;
  coupleId?: string | null;
  authUid?: string | null;
  readOnly?: boolean;
}) {
  const { mode, viewerProfile } = useSpace();
  const streak = useCoupleStreak(cloudStreak);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resolvedPartner = partnerName.trim() || "Người ấy";

  const handleQuickSpark = async () => {
    if (readOnly || busy) return;
    setActionError(null);
    if (mode === "cloud" && coupleId && authUid) {
      setBusy(true);
      try {
        await sendCoupleMessage(coupleId, authUid, viewerProfile.displayName, {
          type: "miss_you",
          content: "Đang nhớ bạn",
        });
        await recordCloudStreakActivity(coupleId, authUid);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Không cập nhật được chuỗi giữ lửa. Thử lại nhé."
        );
      } finally {
        setBusy(false);
      }
      return;
    }
    incrementPreviewMissYou();
    recordPreviewStreakActivity();
  };

  const handleRestore = async () => {
    if (readOnly || busy) return;
    setActionError(null);
    if (mode === "cloud" && coupleId && authUid) {
      setBusy(true);
      try {
        await restoreCloudBrokenStreak(coupleId, authUid);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Không khôi phục được chuỗi giữ lửa."
        );
      } finally {
        setBusy(false);
      }
      return;
    }
    restorePreviewStreak();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Chuỗi giữ lửa mỗi ngày"
    >
      <div className="space-y-4">
        <div
          className={`flex items-center gap-3 rounded-[14px] border p-4 ${
            streak.isActiveToday
              ? "border-ochre/30 bg-ochre-soft"
              : "border-border-hairline bg-surface-subtle/60"
          }`}
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${
              streak.isActiveToday
                ? "bg-ochre text-white"
                : "bg-surface-card text-ink-muted border border-border-hairline"
            }`}
          >
            <Flame
              className={`h-5 w-5 ${streak.isActiveToday ? "fill-current" : ""}`}
              strokeWidth={1.85}
            />
          </div>
          <div className="min-w-0">
            <p className="font-sans text-2xl font-semibold leading-none text-ink-primary">
              <span className="font-mono tabular-nums">{streak.days}</span> ngày liên tiếp
            </p>
            <p className="mt-1.5 text-xs text-ink-secondary">
              {streak.isBroken
                ? `Chuỗi ${streak.previousStreak} ngày vừa bị gián đoạn`
                : streak.isActiveToday
                  ? "Cả hai đã giữ lửa hôm nay!"
                  : streak.isWaitingMe
                    ? `${resolvedPartner} đã giữ lửa · Chờ 1 tương tác từ bạn hôm nay`
                    : `Bạn đã giữ lửa · Đang chờ ${resolvedPartner}`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-border-hairline overflow-hidden rounded-[14px] border border-border-hairline bg-surface-card text-xs">
          <div className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink-primary">Bạn</span>
              {streak.myDoneToday ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft text-sage">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-ochre" />
              )}
            </div>
            <p className="mt-1 text-ink-secondary">
              {streak.myDoneToday ? "Đã tương tác hôm nay" : "Chưa tương tác hôm nay"}
            </p>
          </div>

          <div className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-ink-primary">
                {resolvedPartner}
              </span>
              {streak.partnerDoneToday ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft text-sage">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-ink-muted/40" />
              )}
            </div>
            <p className="mt-1 text-ink-secondary">
              {streak.partnerDoneToday ? "Đã giữ lửa hôm nay" : "Đang chờ hồi âm"}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 rounded-[14px] border border-border-hairline bg-surface-card p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink-primary">
              Mốc tiếp theo: {streak.nextMilestone} ngày
            </span>
            <span className="font-mono tabular-nums text-ink-muted">
              Còn {streak.daysToNextMilestone} ngày
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-ochre transition-all"
              style={{ width: `${streak.progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
            {STREAK_MILESTONES.slice(0, 6).map((m) => {
              const reached = streak.days >= m;
              return (
                <span
                  key={m}
                  className={`font-mono tabular-nums rounded-full px-2 py-0.5 text-xs font-medium ${
                    reached
                      ? "bg-ochre-soft text-ochre"
                      : "bg-surface-subtle text-ink-muted"
                  }`}
                >
                  {m} ngày
                </span>
              );
            })}
          </div>
        </div>

        {actionError && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {actionError}
          </p>
        )}

        {streak.canRestore && (
          <button
            type="button"
            disabled={readOnly || busy}
            onClick={() => void handleRestore()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-ochre/30 bg-ochre-soft px-4 py-2.5 text-xs font-semibold text-ochre transition-colors hover:bg-ochre hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục chuỗi {streak.previousStreak} ngày (1 lần/tháng)</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Link
            href="/chat"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <MessageCircleHeart className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <span>Nhắn 1 câu</span>
          </Link>

          <button
            type="button"
            disabled={readOnly || busy}
            onClick={() => void handleQuickSpark()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
          >
            <Heart className="h-4 w-4 fill-current" />
            <span>{streak.myDoneToday ? "Gửi thêm nhịp nhớ" : "Gửi nhịp nhớ"}</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
