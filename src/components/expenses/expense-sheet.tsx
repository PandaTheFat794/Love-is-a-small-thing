"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseInput,
} from "@/lib/domain/expenses";
import { toLocalDateKey } from "@/lib/domain/streak";

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: "Ăn uống",
  date: "Hẹn hò",
  gift: "Quà tặng",
  travel: "Đi chơi",
  other: "Khác",
};

type UiSplitOption = "equal_me" | "equal_partner" | "me_treat" | "partner_treat";

interface ExpenseSheetProps {
  open: boolean;
  onClose: () => void;
  myUid: string;
  myName: string;
  partnerUid: string;
  partnerName: string;
  readOnly: boolean;
  onCreate: (input: ExpenseInput) => Promise<void>;
}

export function ExpenseSheet({
  open,
  onClose,
  myUid,
  myName,
  partnerUid,
  partnerName,
  readOnly,
  onCreate,
}: ExpenseSheetProps) {
  const [title, setTitle] = useState("");
  const [amountRaw, setAmountRaw] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [splitOption, setSplitOption] = useState<UiSplitOption>("equal_me");
  const [spentDate, setSpentDate] = useState(() => toLocalDateKey(new Date()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      const amount = Math.round(Number(amountRaw));
      const paidByMe =
        splitOption === "equal_me" || splitOption === "me_treat";
      const splitMode =
        splitOption === "me_treat" || splitOption === "partner_treat"
          ? "treat"
          : "equal";

      await onCreate({
        title: title.trim(),
        amount,
        category,
        paidBy: paidByMe ? myUid : partnerUid,
        paidByLabel: paidByMe ? myName : partnerName,
        splitMode,
        spentDate,
      });
      setTitle("");
      setAmountRaw("");
      setSplitOption("equal_me");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa lưu được khoản chi này."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Ghi chi tiêu mới">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Tên khoản chi</span>
          <input
            type="text"
            required
            placeholder="Tên khoản chi (vd: Trà sữa chiều)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[14px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Số tiền</span>
            <input
              type="number"
              min={1000}
              step={1000}
              required
              placeholder="95000"
              value={amountRaw}
              onChange={(e) => setAmountRaw(e.target.value)}
              className="font-mono tabular-nums min-h-[44px] w-full rounded-[14px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Ngày chi</span>
            <input
              type="date"
              required
              value={spentDate}
              onChange={(e) => setSpentDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[14px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink-primary">
            Danh mục
          </span>
          <div className="flex flex-wrap gap-1.5">
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold ${
                  category === cat
                    ? "border-accent bg-accent text-white"
                    : "border-border-strong bg-surface-card text-ink-primary"
                }`}
              >
                {EXPENSE_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink-primary">
            Ai thanh toán
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["equal_me", `${myName} chi`],
                ["equal_partner", `${partnerName} chi`],
                ["me_treat", "Mình mời"],
                ["partner_treat", `${partnerName} mời`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSplitOption(id)}
                className={`min-h-[40px] rounded-[14px] border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  splitOption === id
                    ? "border-accent bg-accent-soft text-accent-ink"
                    : "border-border-hairline bg-surface-subtle text-ink-primary hover:border-border-strong"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[14px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || readOnly}
          className="min-h-[44px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {saving ? "Đang lưu..." : "Lưu khoản chi"}
        </button>
      </form>
    </BottomSheet>
  );
}
