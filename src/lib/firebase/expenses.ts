import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseDb } from "@/lib/firebase/client";

export const EXPENSE_CATEGORIES = [
  "food",
  "date",
  "gift",
  "travel",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_SPLIT_MODES = [
  "equal",
  "me_treat",
  "partner_treat",
] as const;
export type ExpenseSplitMode = (typeof EXPENSE_SPLIT_MODES)[number];

export interface FirestoreExpense {
  id: string;
  createdBy: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string; // uid in cloud, "me" | "partner" in preview
  paidByLabel: string;
  splitMode: ExpenseSplitMode;
  settled: boolean;
  spentDate: string; // YYYY-MM-DD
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
  netOwedToMe: number; // > 0 partner owes me; < 0 I owe partner
  statusText: string;
}

export const EXPENSES_STORAGE_KEY = "smallthing_expenses_v1";
export const EXPENSES_UPDATED_EVENT = "smallthing:expenses-updated";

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

export const INITIAL_PREVIEW_EXPENSES: FirestoreExpense[] = [
  {
    id: "exp-1",
    createdBy: "preview-me",
    title: "Ăn phở cuốn & trà đá Trúc Bạch",
    amount: 260000,
    category: "food",
    paidBy: "me",
    paidByLabel: "Bạn",
    splitMode: "equal",
    settled: false,
    spentDate: "2026-12-04",
    createdAtMs: 1764849600000,
  },
  {
    id: "exp-2",
    createdBy: "preview-partner",
    title: "2 vé xem phim tối cuối tuần",
    amount: 220000,
    category: "date",
    paidBy: "partner",
    paidByLabel: "Minh Anh",
    splitMode: "equal",
    settled: false,
    spentDate: "2026-12-02",
    createdAtMs: 1764676800000,
  },
  {
    id: "exp-3",
    createdBy: "preview-me",
    title: "Ô long nhài sữa Phan Đình Phùng",
    amount: 110000,
    category: "food",
    paidBy: "me",
    paidByLabel: "Bạn",
    splitMode: "me_treat",
    settled: false,
    spentDate: "2026-12-01",
    createdAtMs: 1764590400000,
  },
];

export function formatVnd(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  return `${rounded.toLocaleString("vi-VN")}đ`;
}

export function computeExpenseSummary(
  items: readonly FirestoreExpense[],
  myIdentifier: string = "me",
  partnerName: string = "Minh Anh"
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

    if (item.splitMode === "equal") {
      const half = Math.round(item.amount / 2);
      if (paidByMe) {
        netOwedToMe += half;
      } else {
        netOwedToMe -= half;
      }
    }
  }

  let statusText = "Chi tiêu hai người đang cân bằng";
  if (netOwedToMe > 0) {
    statusText = `${partnerName} cần gửi lại bạn ${formatVnd(netOwedToMe)}`;
  } else if (netOwedToMe < 0) {
    statusText = `Bạn cần gửi lại ${partnerName} ${formatVnd(Math.abs(netOwedToMe))}`;
  }

  return {
    totalSpent,
    myPaidTotal,
    partnerPaidTotal,
    netOwedToMe,
    statusText,
  };
}

export function loadPreviewExpenses(): FirestoreExpense[] {
  if (typeof window === "undefined") return INITIAL_PREVIEW_EXPENSES;
  try {
    const raw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (!raw) return INITIAL_PREVIEW_EXPENSES;
    const parsed = JSON.parse(raw) as FirestoreExpense[];
    return Array.isArray(parsed) ? parsed : INITIAL_PREVIEW_EXPENSES;
  } catch {
    return INITIAL_PREVIEW_EXPENSES;
  }
}

export function savePreviewExpenses(items: FirestoreExpense[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(EXPENSES_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function mapDocToExpense(
  id: string,
  data: Partial<FirestoreExpense>
): FirestoreExpense {
  return {
    id,
    createdBy: data.createdBy ?? "",
    title: data.title ?? "Khoản chi",
    amount: typeof data.amount === "number" ? data.amount : 0,
    category: EXPENSE_CATEGORIES.includes(data.category as ExpenseCategory)
      ? (data.category as ExpenseCategory)
      : "other",
    paidBy: data.paidBy ?? "",
    paidByLabel: data.paidByLabel ?? "Bạn",
    splitMode: EXPENSE_SPLIT_MODES.includes(data.splitMode as ExpenseSplitMode)
      ? (data.splitMode as ExpenseSplitMode)
      : "equal",
    settled: Boolean(data.settled),
    spentDate: data.spentDate ?? "",
    createdAtMs: data.createdAtMs ?? 0,
  };
}

export async function loadExpenses(
  coupleId: string
): Promise<FirestoreExpense[]> {
  const db = getFirebaseDb();
  if (!db) return [];

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "expenses"),
      orderBy("createdAtMs", "desc")
    )
  );
  return snap.docs.map((d) =>
    mapDocToExpense(d.id, d.data() as Partial<FirestoreExpense>)
  );
}

export function subscribeExpenses(
  coupleId: string,
  onExpenses: (items: FirestoreExpense[]) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, "couples", coupleId, "expenses"),
    orderBy("createdAtMs", "desc")
  );
  return onSnapshot(q, (snap) => {
    onExpenses(
      snap.docs.map((d) =>
        mapDocToExpense(d.id, d.data() as Partial<FirestoreExpense>)
      )
    );
  });
}

export async function createExpense(
  coupleId: string,
  uid: string,
  input: ExpenseInput
): Promise<FirestoreExpense> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const validated = expenseInputSchema.parse(input);
  const createdAtMs = Date.now();

  const payload = {
    createdBy: uid,
    ...validated,
    settled: false,
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "expenses"),
    payload
  );

  return {
    id: ref.id,
    createdBy: uid,
    ...validated,
    settled: false,
    createdAtMs,
  };
}

export async function toggleExpenseSettled(
  coupleId: string,
  expenseId: string,
  settled: boolean
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  await updateDoc(doc(db, "couples", coupleId, "expenses", expenseId), {
    settled,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpense(
  coupleId: string,
  expenseId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  await deleteDoc(doc(db, "couples", coupleId, "expenses", expenseId));
}
