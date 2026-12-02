import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MissYouButton } from "@/components/today/miss-you-button";
import { TodayHero } from "@/components/today/today-hero";

export default function TodayPage() {
  return (
    <div className="space-y-5">
      <TodayHero />

      <MissYouButton />

      {/* Quiet Flat Hairline Summary */}
      <section className="divide-y divide-paper-border border-y border-paper-border">
        <Link
          href="/dates"
          className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-paper-soft/50"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">Buổi hẹn tới</p>
            <p className="truncate text-sm font-semibold text-ink-primary">
              Thứ 7, 19:00 · Phố Trúc Bạch
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-sage">
            <span>Trời đẹp · 20–28°C</span>
            <ChevronRight className="h-4 w-4 text-ink-muted" />
          </div>
        </Link>

        <Link
          href="/handbook"
          className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-paper-soft/50"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">
              Nhớ về Minh Anh
            </p>
            <p className="truncate text-sm font-medium text-ink-primary">
              Ô long nhài 30% đường · Dị ứng hải sản có vỏ
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
        </Link>
      </section>

      <p className="text-center text-[11px] text-ink-muted">
        Dữ liệu minh họa · Chi tiêu cặp đôi mở ở v1.1
      </p>
    </div>
  );
}
