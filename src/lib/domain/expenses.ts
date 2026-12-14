import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "food",
  "date",
  "gift",
  "travel",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_SPLIT_MODES = ["equal", "treat"] as const;
export type ExpenseSplitMode = (typeof EXPENSE_SPLIT_MODES)[number];

export interface FirestoreExpense {
  id: string;
  createdBy: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string;
  paidByLabel: string;
  splitMode: ExpenseSplitMode;
  settled: boolean;
  spentDate: string;
  createdAtMs: number;
}

export interface ExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string;
  paidByLabel: string;
  splitMode: ExpenseSplitMode;
  spentDate: string;
}

export interface ExpenseSummary {
  totalSpent: number;
  myPaidTotal: number;
  partnerPaidTotal: number;
  netOwedToMe: number;
  itemCount: number;
  statusText: string;
}

export const expenseInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên khoản chi.").max(140),
  amount: z
    .number()
    .int("Số tiền phải là số nguyên.")
    .min(1000, "Số tiền tối thiểu 1.000đ.")
    .max(500_000_000, "Số tiền quá lớn."),
  category: z.enum(EXPENSE_CATEGORIES),
  paidBy: z.string().trim().min(1).max(120),
  paidByLabel: z.string().trim().min(1).max(80),
  splitMode: z.enum(EXPENSE_SPLIT_MODES),
  spentDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function formatVnd(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  return `${rounded.toLocaleString("vi-VN")}đ`;
}

export function normalizeExpenseSplitMode(raw: unknown): ExpenseSplitMode {
  return raw === "treat" || raw === "me_treat" || raw === "partner_treat"
    ? "treat"
    : "equal";
}

export function computeExpenseSummary(
  items: readonly FirestoreExpense[],
  myIdentifier: string,
  _partnerName = "Người ấy"
): ExpenseSummary {
  let totalSpent = 0;
  let myPaidTotal = 0;
  let partnerPaidTotal = 0;
  let netOwedToMe = 0;

  for (const item of items) {
    totalSpent += item.amount;
    const paidByMe = item.paidBy === myIdentifier;
    if (paidByMe) {
      myPaidTotal += item.amount;
    } else {
      partnerPaidTotal += item.amount;
    }

    if (item.settled) continue;

    if (normalizeExpenseSplitMode(item.splitMode) === "equal") {
      const half = Math.round(item.amount / 2);
      netOwedToMe += paidByMe ? half : -half;
    }
  }

  const statusText =
    items.length === 0
      ? "Chưa có khoản chi nào được ghi"
      : `${items.length} khoản chi đã ghi`;

  return {
    totalSpent,
    myPaidTotal,
    partnerPaidTotal,
    netOwedToMe,
    itemCount: items.length,
    statusText,
  };
}
