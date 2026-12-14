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
import {
  EXPENSE_CATEGORIES,
  EXPENSE_SPLIT_MODES,
  expenseInputSchema,
  formatVnd,
  normalizeExpenseSplitMode,
  type ExpenseCategory,
  type ExpenseInput,
  type ExpenseSplitMode,
  type ExpenseSummary,
  type FirestoreExpense,
} from "@/lib/domain/expenses";
import { getFirebaseDb } from "@/lib/firebase/client";

export {
  EXPENSE_CATEGORIES,
  EXPENSE_SPLIT_MODES,
  expenseInputSchema,
  formatVnd,
  normalizeExpenseSplitMode,
};
export type {
  ExpenseCategory,
  ExpenseInput,
  ExpenseSplitMode,
  ExpenseSummary,
  FirestoreExpense,
};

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
    splitMode: normalizeExpenseSplitMode(data.splitMode),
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
  onExpenses: (items: FirestoreExpense[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, "couples", coupleId, "expenses"),
    orderBy("createdAtMs", "desc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onExpenses(
        snap.docs.map((d) =>
          mapDocToExpense(d.id, d.data() as Partial<FirestoreExpense>)
        )
      );
    },
    (err) => {
      onError?.(
        err instanceof Error
          ? err
          : new Error("Không tải được danh sách chi tiêu.")
      );
    }
  );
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

  const normalizedInput = {
    ...input,
    splitMode: normalizeExpenseSplitMode(input.splitMode),
  };
  const validated = expenseInputSchema.parse(normalizedInput);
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
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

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
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  await deleteDoc(doc(db, "couples", coupleId, "expenses", expenseId));
}
