"use client";

import { Wallet } from "lucide-react";
import { formatVnd, type ExpenseSummary } from "@/lib/domain/expenses";

interface ExpenseSummaryBarProps {
  summary: ExpenseSummary;
  myName: string;
  partnerName: string;
}

export function ExpenseSummaryBar({
  summary,
  myName,
  partnerName,
}: ExpenseSummaryBarProps) {
  return (
    <section
      aria-label="Tổng hợp chi tiêu hai người"
      className="overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_20px_rgba(17,24,39,0.05)]"
    >
      <div className="space-y-2 border-b border-border-hairline p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Wallet className="h-4 w-4 text-sage" />
            <span>Tổng chi tiêu</span>
          </span>
        </div>
        <p className="font-sans tabular-nums text-[26px] font-bold tracking-[-0.02em] text-ink-primary">
          {formatVnd(summary.totalSpent)}
        </p>
        <p className="inline-flex rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary">
          {summary.statusText}
        </p>
      </div>

      <div className="grid grid-cols-2 divide-x divide-border-hairline">
        <div className="p-4">
          <span className="text-xs font-medium text-ink-muted">
            {myName} đã chi
          </span>
          <p className="font-sans tabular-nums mt-1 text-base font-semibold text-ink-primary">
            {formatVnd(summary.myPaidTotal)}
          </p>
        </div>
        <div className="p-4">
          <span className="text-xs font-medium text-ink-muted">
            {partnerName} đã chi
          </span>
          <p className="font-sans tabular-nums mt-1 text-base font-semibold text-ink-primary">
            {formatVnd(summary.partnerPaidTotal)}
          </p>
        </div>
      </div>
    </section>
  );
}
