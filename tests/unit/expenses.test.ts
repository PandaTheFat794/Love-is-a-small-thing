import { describe, expect, it } from "vitest";
import {
  computeExpenseSummary,
  expenseInputSchema,
  formatVnd,
  type FirestoreExpense,
} from "@/lib/firebase/expenses";

describe("Couple Expenses & Split Calculation", () => {
  it("formats VND currency cleanly", () => {
    expect(formatVnd(260000)).toBe("260.000đ");
    expect(formatVnd(0)).toBe("0đ");
  });

  it("validates expense inputs with Zod", () => {
    expect(
      expenseInputSchema.safeParse({
        title: "Cà phê sáng",
        amount: 500, // under 1000 min
        category: "food",
        paidBy: "me",
        paidByLabel: "Bạn",
        splitMode: "equal",
        spentDate: "2026-12-05",
      }).success
    ).toBe(false);

    expect(
      expenseInputSchema.safeParse({
        title: "Trà sữa chiều",
        amount: 95000,
        category: "food",
        paidBy: "me",
        paidByLabel: "Bạn",
        splitMode: "equal",
        spentDate: "2026-12-05",
      }).success
    ).toBe(true);
  });

  it("computes total spent, 50/50 net balance, and ignores settled/treat items in debt", () => {
    const sample: FirestoreExpense[] = [
      {
        id: "1",
        createdBy: "me",
        title: "Phở cuốn",
        amount: 260000,
        category: "food",
        paidBy: "me",
        paidByLabel: "Bạn",
        splitMode: "equal",
        settled: false,
        spentDate: "2026-12-04",
        createdAtMs: 1,
      },
      {
        id: "2",
        createdBy: "partner",
        title: "Vé xem phim",
        amount: 200000,
        category: "date",
        paidBy: "partner",
        paidByLabel: "Minh Anh",
        splitMode: "equal",
        settled: false,
        spentDate: "2026-12-03",
        createdAtMs: 2,
      },
      {
        id: "3",
        createdBy: "me",
        title: "Trà sữa mời riêng",
        amount: 100000,
        category: "food",
        paidBy: "me",
        paidByLabel: "Bạn",
        splitMode: "me_treat",
        settled: false,
        spentDate: "2026-12-02",
        createdAtMs: 3,
      },
      {
        id: "4",
        createdBy: "partner",
        title: "Khoản đã thanh toán",
        amount: 400000,
        category: "gift",
        paidBy: "partner",
        paidByLabel: "Minh Anh",
        splitMode: "equal",
        settled: true,
        spentDate: "2026-12-01",
        createdAtMs: 4,
      },
    ];

    const summary = computeExpenseSummary(sample, "me", "Minh Anh");
    expect(summary.totalSpent).toBe(960000);
    expect(summary.myPaidTotal).toBe(360000);
    expect(summary.partnerPaidTotal).toBe(600000);
    expect(summary.netOwedToMe).toBe(30000);
    expect(summary.statusText).toBe("Minh Anh cần gửi lại bạn 30.000đ");
  });
});
