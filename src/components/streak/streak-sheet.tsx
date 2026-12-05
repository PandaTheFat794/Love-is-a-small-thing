"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Flame, Heart, MessageCircleHeart, RotateCcw } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { sendMissYouPulse } from "@/lib/chat/preview-store";
import {
  recordCloudStreakActivity,
  restoreCloudBrokenStreak,
} from "@/lib/firebase/space-sync";
import {
  createDefaultStreakState,
  getStreakSummary,
  loadStreakState,
  recordMyStreakActivity,
  restoreBrokenStreak,
  STREAK_MILESTONES,
  STREAK_UPDATED_EVENT,
  type CoupleStreakState,
  type StreakSummary,
} from "@/lib/streak/daily-streak";

export function useCoupleStreak(
  cloudStreak?: CoupleStreakState | null
): StreakSummary {
  const [localSummary, setLocalSummary] = useState<StreakSummary>(() =>
    getStreakSummary(createDefaultStreakState())
  );

  useEffect(() => {
    const sync = () => setLocalSummary(getStreakSummary(loadStreakState()));
    sync();
    window.addEventListener(STREAK_UPDATED_EVENT, sync);
    return () => window.removeEventListener(STREAK_UPDATED_EVENT, sync);
  }, []);

  if (cloudStreak) {
    return getStreakSummary(cloudStreak);
  }
  return localSummary;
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
    ? "border-paper-border bg-paper-soft text-ink-muted"
    : isActiveToday
      ? "border-ochre/30 bg-ochre-soft text-ochre"
      : "border-paper-border-strong bg-paper-surface text-ink-secondary hover:border-ochre/40";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Chuỗi giữ lửa ${days} ngày`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border font-semibold transition-transform active:scale-95 ${toneClass} ${
        compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <Flame
        className={`h-3.5 w-3.5 shrink-0 ${
          isActiveToday && !isBroken ? "fill-current" : ""
        }`}
        strokeWidth={2}
      />
      <span className="tabular-nums">
        {compact ? days : `${days} ngày`}
      </span>
    </button>
  );
}

export function StreakDetailSheet({
  open,
  onClose,
  partnerName = "Minh Anh",
  cloudStreak,
  coupleId,
  authUid,
}: {
  open: boolean;
  onClose: () => void;
  partnerName?: string;
  cloudStreak?: CoupleStreakState | null;
  coupleId?: string | null;
  authUid?: string | null;
}) {
  const streak = useCoupleStreak(cloudStreak);

  const handleQuickSpark = () => {
    if (coupleId && authUid) {
      void recordCloudStreakActivity(coupleId, authUid);
      return;
    }
    sendMissYouPulse("Bạn");
    recordMyStreakActivity();
  };

  const handleRestore = () => {
    if (coupleId && authUid) {
      void restoreCloudBrokenStreak(coupleId, authUid);
      return;
    }
    restoreBrokenStreak();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Chuỗi giữ lửa mỗi ngày"
    >
      <div className="space-y-4">
        {/* Flame Hero Summary */}
        <div
          className={`flex items-center justify-between gap-3 rounded-[22px] border p-4 ${
            streak.isActiveToday
              ? "border-ochre/25 bg-ochre-soft/75"
              : "border-paper-border bg-paper-soft/70"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                streak.isActiveToday
                  ? "bg-ochre text-white shadow-sm"
                  : "bg-white text-ink-muted"
              }`}
            >
              <Flame
                className={`h-6 w-6 ${streak.isActiveToday ? "fill-current" : ""}`}
              />
            </div>
            <div>
              <p className="font-display text-2xl font-bold leading-none text-ink-primary">
                <span className="tabular-nums">{streak.days}</span> ngày liên tiếp
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {streak.isBroken
                  ? `Chuỗi ${streak.previousStreak} ngày vừa bị gián đoạn`
                  : streak.isActiveToday
                    ? "Cả hai đã giữ lửa hôm nay!"
                    : streak.isWaitingMe
                      ? `${partnerName} đã giữ lửa · Chờ 1 tin từ bạn hôm nay`
                      : `Bạn đã giữ lửa · Đang chờ ${partnerName}`}
              </p>
            </div>
          </div>
        </div>

        {/* Today Dual Check-in */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl border border-paper-border bg-paper-bg/70 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-ink-primary">Bạn</span>
              {streak.myDoneToday ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft text-sage">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-ochre" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-ink-secondary">
              {streak.myDoneToday ? "Đã tương tác hôm nay" : "Chưa nhắn hôm nay"}
            </p>
          </div>

          <div className="rounded-2xl border border-paper-border bg-paper-bg/70 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-ink-primary">{partnerName}</span>
              {streak.partnerDoneToday ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft text-sage">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-ink-muted/40" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-ink-secondary">
              {streak.partnerDoneToday ? "Đã giữ lửa hôm nay" : "Đang chờ hồi âm"}
            </p>
          </div>
        </div>

        {/* Milestone Progress */}
        <div className="space-y-2 rounded-2xl border border-paper-border p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink-primary">
              Mốc tiếp theo: {streak.nextMilestone} ngày
            </span>
            <span className="tabular-nums text-ink-muted">
              Còn {streak.daysToNextMilestone} ngày
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-paper-soft">
            <div
              className="h-full rounded-full bg-ochre transition-all"
              style={{ width: `${streak.progressPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            {STREAK_MILESTONES.slice(0, 6).map((m) => {
              const reached = streak.days >= m;
              return (
                <span
                  key={m}
                  className={`tabular-nums rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    reached
                      ? "bg-ochre-soft text-ochre"
                      : "bg-paper-soft text-ink-muted"
                  }`}
                >
                  {m}d
                </span>
              );
            })}
          </div>
        </div>

        {/* Restore Broken Streak (1x/month) */}
        {streak.canRestore && (
          <button
            type="button"
            onClick={handleRestore}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-ochre/30 bg-ochre-soft px-4 py-2.5 text-xs font-semibold text-ochre transition-colors hover:bg-ochre hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục chuỗi {streak.previousStreak} ngày (1 lần/tháng)</span>
          </button>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Link
            href="/chat"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-bg px-3.5 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:border-accent hover:text-accent"
          >
            <MessageCircleHeart className="h-3.5 w-3.5 text-accent" />
            <span>Nhắn 1 câu</span>
          </Link>

          <button
            type="button"
            onClick={handleQuickSpark}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-accent px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span>{streak.myDoneToday ? "Thả thêm tim" : "Thả tim giữ lửa"}</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
