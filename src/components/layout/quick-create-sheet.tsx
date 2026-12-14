"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarHeart,
  Camera,
  ChevronRight,
  Heart,
  Lock,
  Palette,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { sendCoupleMessage } from "@/lib/firebase/chat";
import { recordCloudStreakActivity } from "@/lib/firebase/space-sync";
import {
  incrementPreviewMissYou,
  recordPreviewStreakActivity,
} from "@/lib/preview/store";

interface QuickCreateSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  mode: "loading" | "preview" | "cloud";
  coupleId: string | null;
  viewerUid: string;
  viewerName: string;
  readOnly: boolean;
  onOpenBgPicker: () => void;
}

export function QuickCreateSheet({
  open,
  onClose,
  title,
  mode,
  coupleId,
  viewerUid,
  viewerName,
  readOnly,
  onOpenBgPicker,
}: QuickCreateSheetProps) {
  const [pulseFeedback, setPulseFeedback] = useState(false);
  const [pulseError, setPulseError] = useState<string | null>(null);

  const handleQuickPulse = async () => {
    if (readOnly) return;
    setPulseError(null);
    try {
      if (mode === "cloud" && coupleId) {
        await sendCoupleMessage(coupleId, viewerUid, viewerName, {
          type: "miss_you",
          content: "Đang nhớ bạn",
        });
        await recordCloudStreakActivity(coupleId, viewerUid);
      } else {
        incrementPreviewMissYou();
        recordPreviewStreakActivity();
      }
      setPulseFeedback(true);
      setTimeout(() => {
        setPulseFeedback(false);
        onClose();
      }, 650);
    } catch (err) {
      setPulseError(
        err instanceof Error ? err.message : "Chưa gửi được nhịp nhớ. Thử lại nhé."
      );
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="space-y-3">
        {pulseError && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {pulseError}
          </p>
        )}

        <div className="divide-y divide-border-hairline overflow-hidden rounded-[14px] border border-border-hairline bg-surface-card">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => void handleQuickPulse()}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-surface-subtle/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                <Heart className="h-4 w-4 fill-current" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink-primary">
                  {pulseFeedback ? "Đã gửi nhịp nhớ!" : "Gửi nhịp nhớ"}
                </p>
                <p className="text-xs text-ink-secondary">
                  Nhắn nhẹ để người ấy biết bạn đang nhớ
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          {[
            {
              href: "/memories",
              icon: Camera,
              label: "Đăng khoảnh khắc",
              desc: "Ảnh, nhật ký và địa điểm đã đi",
            },
            {
              href: "/dates",
              icon: CalendarHeart,
              label: "Lên lịch hẹn",
              desc: "Xem thời tiết ngày hẹn và lưu lịch",
            },
            {
              href: "/handbook",
              icon: Lock,
              label: "Ghi chú bí mật",
              desc: "Lưu riêng trong sổ tay về nhau",
            },
            {
              href: "/expenses",
              icon: Wallet,
              label: "Ghi chi tiêu",
              desc: "Ghi lại các khoản chi chung",
            },
          ].map(({ href, icon: Icon, label, desc }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className="flex min-h-[56px] items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-surface-subtle/60"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-ink-primary">
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-primary">{label}</p>
                  <p className="text-xs text-ink-secondary">{desc}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
            </Link>
          ))}
        </div>

        <button
          type="button"
          disabled={readOnly}
          onClick={() => {
            onClose();
            onOpenBgPicker();
          }}
          className="flex min-h-[46px] w-full items-center justify-between rounded-[10px] border border-border-hairline bg-surface-canvas px-3.5 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex items-center gap-2.5">
            <Palette className="h-4 w-4 text-ink-secondary" strokeWidth={1.8} />
            <span>Đổi nền không gian</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
        </button>
      </div>
    </BottomSheet>
  );
}
