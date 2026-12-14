"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  EXPENSE_CATEGORY_LABELS,
  ExpenseSheet,
} from "@/components/expenses/expense-sheet";
import { ExpenseSummaryBar } from "@/components/expenses/expense-summary-bar";
import { useSpace } from "@/components/providers/space-provider";
import {
  EXPENSE_CATEGORIES,
  computeExpenseSummary,
  formatVnd,
  type ExpenseCategory,
  type ExpenseInput,
  type FirestoreExpense,
} from "@/lib/domain/expenses";
import { isCoupleReadOnly } from "@/lib/domain/safety";

function formatShortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  return m ? `${m[3]}/${m[2]}` : iso;
}
import {
  createExpense,
  deleteExpense,
  subscribeExpenses,
} from "@/lib/firebase/expenses";
import {
  PREVIEW_UPDATED_EVENT,
  loadPreviewExpenses,
  savePreviewExpenses,
} from "@/lib/preview/store";

export function ExpensesWorkspace() {
  const { mode, space, coupleStatus, viewerProfile, partnerName } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [items, setItems] = useState<FirestoreExpense[]>([]);
  const [filter, setFilter] = useState<ExpenseCategory | "all">("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const partnerUid = useMemo(
    () =>
      space?.memberIds.find((id) => id !== viewerProfile.uid) ??
      (mode === "preview" ? "preview-partner" : "partner"),
    [mode, space?.memberIds, viewerProfile.uid]
  );

  const syncPreview = useCallback(() => {
    setItems(loadPreviewExpenses());
    setError(null);
  }, []);

  useEffect(() => {
    if (mode === "loading") return;
    if (mode === "preview") {
      syncPreview();
      window.addEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
      return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
    }
    if (!space) {
      setItems([]);
      return;
    }
    const unsub = subscribeExpenses(
      space.coupleId,
      (loaded) => {
        setError(null);
        setItems(loaded);
      },
      (err) => setError(err.message)
    );
    return () => unsub();
  }, [mode, retryTick, space, syncPreview]);

  const summary = useMemo(
    () => computeExpenseSummary(items, viewerProfile.uid, partnerName),
    [items, partnerName, viewerProfile.uid]
  );

  const filtered =
    filter === "all" ? items : items.filter((i) => i.category === filter);

  const handleCreate = async (input: ExpenseInput) => {
    setError(null);
    if (mode === "cloud" && space) {
      await createExpense(space.coupleId, viewerProfile.uid, input);
      return;
    }
    const created: FirestoreExpense = {
      id: `preview-exp-${Date.now()}`,
      createdBy: viewerProfile.uid,
      ...input,
      settled: false,
      createdAtMs: Date.now(),
    };
    savePreviewExpenses([created, ...items]);
  };

  const handleDelete = async (item: FirestoreExpense) => {
    if (readOnly) return;
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await deleteExpense(space.coupleId, item.id);
        return;
      }
      savePreviewExpenses(items.filter((x) => x.id !== item.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không xóa được khoản chi lúc này."
      );
    }
  };

  if (mode === "loading") {
    return (
      <div aria-label="Đang tải chi tiêu" className="space-y-4">
        <div className="h-44 animate-pulse rounded-[24px] bg-surface-subtle" />
        <div className="h-80 animate-pulse rounded-[24px] bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Quay lại Không gian"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-sans truncate text-[22px] font-bold tracking-[-0.02em] text-ink-primary">
              Chi tiêu chung
            </h1>
            <p className="truncate text-xs text-ink-secondary">
              Ghi các khoản chi hai người
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={readOnly}
          onClick={() => setSheetOpen(true)}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(225,29,72,0.24)] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
        >
          <Plus className="h-4 w-4" />
          <span>Ghi chi tiêu</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-danger/25 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setRetryTick((n) => n + 1);
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-surface-card px-3.5 py-1 font-semibold text-ink-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div className="space-y-4">
        <ExpenseSummaryBar
          summary={summary}
          myName={viewerProfile.displayName}
          partnerName={partnerName}
        />

        <section
          aria-label="Sổ thu chi hai người"
          className="overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
        >
          <div className="flex flex-wrap gap-1.5 border-b border-border-hairline bg-surface-subtle/35 px-4 py-3">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                filter === "all"
                  ? "bg-accent text-white"
                  : "border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Tất cả ({items.length})
            </button>
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  filter === cat
                    ? "bg-accent text-white"
                    : "border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {EXPENSE_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-ink-primary">
                Chưa có khoản chi nào
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Bấm “Ghi chi tiêu” để thêm bữa ăn hoặc buổi hẹn vừa rồi.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border-hairline">
              {filtered.map((item) => (
                <li
                  key={item.id}
                  className="space-y-2 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-sm font-semibold leading-snug text-ink-primary">
                      {item.title}
                    </p>
                    <span className="font-sans tabular-nums shrink-0 text-sm font-bold text-ink-primary">
                      {formatVnd(item.amount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                      <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-medium text-ink-secondary">
                        {EXPENSE_CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-sans tabular-nums">
                        {formatShortDate(item.spentDate)}
                      </span>
                      <span className="truncate">
                        · {item.paidByLabel}{" "}
                        {item.splitMode === "treat" ? "mời" : "chi"}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={readOnly}
                      aria-label="Xóa khoản chi"
                      onClick={() => void handleDelete(item)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ExpenseSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        myUid={viewerProfile.uid}
        myName={viewerProfile.displayName}
        partnerUid={partnerUid}
        partnerName={partnerName}
        readOnly={readOnly}
        onCreate={handleCreate}
      />
    </div>
  );
}
