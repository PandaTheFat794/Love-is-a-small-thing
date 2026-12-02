"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { ChevronRight } from "lucide-react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { loadDatePlans } from "@/lib/firebase/dates";
import { loadCoupleHandbooks } from "@/lib/firebase/handbook";
import { getUserSpace } from "@/lib/firebase/pairing";

const PREVIEW_SUMMARY = {
  dateText: "Thứ 7, 19:00 · Phố Trúc Bạch",
  dateRight: "Trời đẹp · 20–28°C",
  handbookTitle: "Nhớ về Minh Anh",
  handbookText: "Ô long nhài 30% đường · Dị ứng hải sản có vỏ",
};

export function TodaySummary() {
  const [isLiveCloud, setIsLiveCloud] = useState(false);
  const [summary, setSummary] = useState(PREVIEW_SUMMARY);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setIsLiveCloud(false);
        setSummary(PREVIEW_SUMMARY);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setIsLiveCloud(true);
      try {
        const [plans, hb] = await Promise.all([
          loadDatePlans(space.coupleId),
          loadCoupleHandbooks(
            space.coupleId,
            user.uid,
            space.displayName,
            space.nickname
          ),
        ]);

        const nextPlan = plans[0];
        const dateText = nextPlan
          ? `${nextPlan.date}, ${nextPlan.time} · ${nextPlan.location || nextPlan.title}`
          : "Chưa có lịch hẹn sắp tới — chạm để lên lịch";
        const dateRight = nextPlan ? nextPlan.statusLabel : "Lên lịch";

        const targetProfile = hb.partner ?? hb.mine;
        const handbookTitle = hb.partner
          ? `Nhớ về ${hb.partner.name}`
          : "Sổ tay của bạn";
        const parts: string[] = [];
        if (targetProfile.drinks[0]?.name) {
          parts.push(targetProfile.drinks[0].name);
        }
        if (targetProfile.allergies.trim()) {
          parts.push(`Dị ứng ${targetProfile.allergies}`);
        }
        const handbookText =
          parts.length > 0
            ? parts.join(" · ")
            : "Chạm để cập nhật món tủ & lưu ý dị ứng";

        setSummary({
          dateText,
          dateRight,
          handbookTitle,
          handbookText,
        });
      } catch {
        // Keep fallback values on transient fetch failure
      }
    });

    return () => unsub();
  }, []);

  return (
    <>
      {/* Quiet Flat Hairline Summary */}
      <section className="divide-y divide-paper-border border-y border-paper-border">
        <Link
          href="/dates"
          className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-paper-soft/50"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">Buổi hẹn tới</p>
            <p className="truncate text-sm font-semibold text-ink-primary">
              {summary.dateText}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-sage">
            <span>{summary.dateRight}</span>
            <ChevronRight className="h-4 w-4 text-ink-muted" />
          </div>
        </Link>

        <Link
          href="/handbook"
          className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-paper-soft/50"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">
              {summary.handbookTitle}
            </p>
            <p className="truncate text-sm font-medium text-ink-primary">
              {summary.handbookText}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
        </Link>
      </section>

      <p className="text-center text-[11px] text-ink-muted">
        {isLiveCloud
          ? "Chi tiêu cặp đôi mở ở v1.1"
          : "Dữ liệu minh họa · Chi tiêu cặp đôi mở ở v1.1"}
      </p>
    </>
  );
}
