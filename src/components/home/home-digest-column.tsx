"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  ChevronRight,
  Images,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  calculateDaysUntilDate,
  type FirestoreDatePlan,
  type FirestoreMilestone,
} from "@/lib/domain/dates";
import {
  computeExpenseSummary,
  formatVnd,
  type FirestoreExpense,
} from "@/lib/domain/expenses";
import type { PartnerNote } from "@/lib/domain/handbook";
import {
  normalizeMemoryImages,
  type FirestoreMemory,
} from "@/lib/domain/memories";

interface HomeDigestColumnProps {
  nextDate: FirestoreDatePlan | null;
  upcomingMilestone: FirestoreMilestone | null;
  expenses: readonly FirestoreExpense[];
  memories: readonly FirestoreMemory[];
  latestNote: PartnerNote | null;
  viewerUid: string;
  partnerName: string;
}

function formatShortDate(isoOrText: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoOrText.trim());
  if (!match) return isoOrText;
  return `${match[3]}/${match[2]}`;
}

export function HomeDigestColumn({
  nextDate,
  upcomingMilestone,
  expenses,
  memories,
  latestNote,
  viewerUid,
  partnerName,
}: HomeDigestColumnProps) {
  const expenseSummary = computeExpenseSummary(expenses, viewerUid, partnerName);
  const milestoneCountdown = upcomingMilestone
    ? calculateDaysUntilDate(
        upcomingMilestone.milestoneDate,
        upcomingMilestone.isRecurringYearly
      )
    : null;
  const recentMemories = memories.slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="divide-y divide-border-hairline border-t border-b border-border-hairline">
        <Link
          href="/dates"
          className="flex min-h-[46px] items-center justify-between gap-3 py-2.5 transition-colors hover:bg-surface-subtle/50"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary">
              {nextDate ? (
                <CalendarHeart className="h-4 w-4 text-accent" strokeWidth={1.85} />
              ) : (
                <Sparkles className="h-4 w-4 text-ochre" strokeWidth={1.85} />
              )}
            </span>
            <span className="min-w-0 truncate text-sm font-medium text-ink-primary">
              {nextDate ? (
                <>
                  <span className="tabular-nums font-semibold">
                    {formatShortDate(nextDate.date)} {nextDate.time}
                  </span>
                  {" · "}
                  {nextDate.title}
                </>
              ) : upcomingMilestone && milestoneCountdown ? (
                <>
                  {upcomingMilestone.title} ·{" "}
                  <span className="font-mono tabular-nums font-semibold text-ochre">
                    {milestoneCountdown.label}
                  </span>
                </>
              ) : (
                "Lên lịch buổi hẹn tiếp theo"
              )}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-ink-muted">
            <span>{nextDate ? "Buổi hẹn" : "Mốc nhớ"}</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
          </span>
        </Link>

        <Link
          href="/expenses"
          className="flex min-h-[46px] items-center justify-between gap-3 py-2.5 transition-colors hover:bg-surface-subtle/50"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-sage">
              <Wallet className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span className="truncate text-sm font-medium text-ink-primary">
              Chi tiêu tháng này
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <span className="font-mono tabular-nums text-sm font-semibold text-sage">
              {expenses.length > 0
                ? formatVnd(expenseSummary.totalSpent)
                : "Chưa có chi"}
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" strokeWidth={1.8} />
          </span>
        </Link>
      </div>

      <section aria-label="Khoảnh khắc gần đây" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-primary">
            Khoảnh khắc gần đây
          </h2>
          <Link
            href="/memories"
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-accent-ink hover:underline"
          >
            <span>Tất cả</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentMemories.length > 0 ? (
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 no-scrollbar">
            {recentMemories.map((memory) => {
              const thumb = normalizeMemoryImages(memory)[0] ?? null;
              return (
                <Link
                  key={memory.id}
                  href="/memories"
                  className="w-[72%] shrink-0 snap-start overflow-hidden rounded-[20px] border border-border-hairline bg-surface-card transition-transform active:scale-[0.99]"
                >
                  {thumb ? (
                    <div className="aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                      <img
                        src={thumb}
                        alt={memory.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col justify-between bg-surface-subtle/75 p-4">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-card text-accent">
                        <Images className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <p className="line-clamp-3 text-sm leading-relaxed text-ink-secondary">
                        {memory.content || memory.title}
                      </p>
                    </div>
                  )}
                  <div className="p-3.5">
                    <p className="truncate text-sm font-semibold text-ink-primary">
                      {memory.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                      {memory.date}
                      {memory.location ? ` · ${memory.location}` : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <Link
            href="/memories"
            className="flex items-center gap-3.5 rounded-[20px] border border-border-hairline bg-surface-card p-4 transition-colors hover:bg-surface-subtle/40"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
              <Images className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-primary">
                Chưa có kỷ niệm nào
              </p>
              <p className="text-xs leading-relaxed text-ink-secondary">
                Lưu lại bức ảnh hoặc mẩu chuyện đầu tiên của hai bạn.
              </p>
            </div>
          </Link>
        )}
      </section>

      <Link
        href="/handbook"
        className="block rounded-[20px] border border-border-hairline bg-surface-card p-4 transition-colors hover:bg-surface-subtle/30 active:scale-[0.99]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
            <BookHeart className="h-4 w-4 text-accent" strokeWidth={1.85} />
            <span>Điều nhỏ bé gần đây</span>
          </div>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
        </div>

        {latestNote ? (
          <div className="mt-2.5 space-y-1">
            <p className="line-clamp-2 text-[14px] leading-relaxed text-ink-primary">
              “{latestNote.content}”
            </p>
            <p className="text-[11px] font-medium text-ink-muted">
              {latestNote.title} · {latestNote.date}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            Chưa có ghi chú nào. Viết điều đầu tiên bạn để ý về {partnerName}.
          </p>
        )}
      </Link>
    </div>
  );
}
