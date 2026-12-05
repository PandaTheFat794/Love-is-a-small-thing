"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  CheckCircle2,
  ChevronLeft,
  Circle,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  computeExpenseSummary,
  createExpense,
  deleteExpense,
  EXPENSES_UPDATED_EVENT,
  formatVnd,
  INITIAL_PREVIEW_EXPENSES,
  loadPreviewExpenses,
  savePreviewExpenses,
  subscribeExpenses,
  toggleExpenseSettled,
  type ExpenseCategory,
  type ExpenseSplitMode,
  type FirestoreExpense,
} from "@/lib/firebase/expenses";
import { getUserSpace } from "@/lib/firebase/pairing";
import { toLocalDateKey } from "@/lib/streak/daily-streak";

type FilterCategory = "all" | ExpenseCategory;

const CATEGORY_LABELS: Record<FilterCategory, string> = {
  all: "Tất cả",
  food: "Ăn uống",
  date: "Hẹn hò",
  gift: "Quà tặng",
  travel: "Đi lại",
  other: "Khác",
};

const SPLIT_LABELS: Record<ExpenseSplitMode, string> = {
  equal: "Chia đôi 50/50",
  me_treat: "Mình mời",
  partner_treat: "Người ấy mời",
};

export function ExpensesPreview() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [items, setItems] = useState<FirestoreExpense[]>(INITIAL_PREVIEW_EXPENSES);
  const [filterCat, setFilterCat] = useState<FilterCategory>("all");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [amountDraft, setAmountDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState<ExpenseCategory>("food");
  const [paidByDraft, setPaidByDraft] = useState<"me" | "partner">("me");
  const [splitDraft, setSplitDraft] = useState<ExpenseSplitMode>("equal");
  const [dateDraft, setDateDraft] = useState(() => toLocalDateKey());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isLiveCloud = Boolean(authUid && coupleId);
  const partnerLabel = isLiveCloud ? "Người ấy" : "Minh Anh";

  useEffect(() => {
    if (isLiveCloud) return;
    const sync = () => setItems(loadPreviewExpenses());
    sync();
    window.addEventListener(EXPENSES_UPDATED_EVENT, sync);
    return () => window.removeEventListener(EXPENSES_UPDATED_EVENT, sync);
  }, [isLiveCloud]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    let unsub: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsub) {
        unsub();
        unsub = null;
      }
      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }
      const space = await getUserSpace(user.uid);
      if (!space) return;
      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);
      unsub = subscribeExpenses(space.coupleId, (cloudItems) => {
        setItems(cloudItems);
      });
    });

    return () => {
      unsubAuth();
      if (unsub) unsub();
    };
  }, []);

  const summary = useMemo(
    () =>
      computeExpenseSummary(
        items,
        isLiveCloud && authUid ? authUid : "me",
        partnerLabel
      ),
    [items, isLiveCloud, authUid, partnerLabel]
  );

  const filteredItems = useMemo(
    () =>
      filterCat === "all"
        ? items
        : items.filter((it) => it.category === filterCat),
    [items, filterCat]
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleDraft.trim();
    const numericAmount = Number(amountDraft.replace(/\D/g, ""));
    if (!cleanTitle) {
      setFormError("Vui lòng nhập tên khoản chi.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      setFormError("Vui lòng nhập số tiền từ 1.000đ trở lên.");
      return;
    }
    setFormError(null);
    setSaving(true);

    try {
      const paidByVal =
        paidByDraft === "me"
          ? isLiveCloud && authUid
            ? authUid
            : "me"
          : "partner";
      const paidByLabel = paidByDraft === "me" ? authName : partnerLabel;

      if (isLiveCloud && coupleId && authUid) {
        await createExpense(coupleId, authUid, {
          title: cleanTitle,
          amount: Math.round(numericAmount),
          category: categoryDraft,
          paidBy: paidByVal,
          paidByLabel,
          splitMode: splitDraft,
          spentDate: dateDraft || toLocalDateKey(),
        });
      } else {
        const next: FirestoreExpense = {
          id: `exp-${Date.now()}`,
          createdBy: "preview-me",
          title: cleanTitle,
          amount: Math.round(numericAmount),
          category: categoryDraft,
          paidBy: paidByDraft,
          paidByLabel: paidByDraft === "me" ? "Bạn" : "Minh Anh",
          splitMode: splitDraft,
          settled: false,
          spentDate: dateDraft || toLocalDateKey(),
          createdAtMs: Date.now(),
        };
        const updated = [next, ...items];
        setItems(updated);
        savePreviewExpenses(updated);
      }

      setTitleDraft("");
      setAmountDraft("");
      setSplitDraft("equal");
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSettled = async (item: FirestoreExpense) => {
    const nextSettled = !item.settled;
    if (isLiveCloud && coupleId) {
      await toggleExpenseSettled(coupleId, item.id, nextSettled);
      return;
    }
    const updated = items.map((it) =>
      it.id === item.id ? { ...it, settled: nextSettled } : it
    );
    setItems(updated);
    savePreviewExpenses(updated);
  };

  const handleDelete = async (id: string) => {
    if (isLiveCloud && coupleId) {
      await deleteExpense(coupleId, id);
      return;
    }
    const updated = items.filter((it) => it.id !== id);
    setItems(updated);
    savePreviewExpenses(updated);
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="Quay lại Không gian"
            className="bento-tile flex h-9 w-9 items-center justify-center rounded-full text-ink-primary transition-colors hover:text-accent"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </Link>
          <div>
            <h1 className="font-display text-xl font-bold text-ink-primary">
              Chi tiêu chung
            </h1>
            <p className="text-[11px] text-ink-secondary">
              Ghi lại các buổi hẹn và chia nhẹ nhàng
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setSheetOpen(true);
          }}
          className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Ghi chi tiêu</span>
        </button>
      </header>

      {/* Monthly Balance Summary Card */}
      <section className="hero-soft-blush space-y-3 rounded-[24px] p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-accent-ink">
            <Wallet className="h-3.5 w-3.5" />
            <span>Tổng chi đã ghi</span>
          </span>
          <span className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
            {items.length} khoản
          </span>
        </div>

        <p className="font-display tabular-nums text-[32px] font-extrabold leading-none text-ink-primary">
          {formatVnd(summary.totalSpent)}
        </p>

        <p className="rounded-2xl bg-white/75 px-3 py-2 text-xs font-medium text-ink-primary">
          {summary.statusText}
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-2xl bg-white/65 px-3 py-2">
            <p className="text-[10.5px] text-ink-muted">Bạn đã trả</p>
            <p className="tabular-nums font-bold text-ink-primary">
              {formatVnd(summary.myPaidTotal)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/65 px-3 py-2">
            <p className="text-[10.5px] text-ink-muted">{partnerLabel} đã trả</p>
            <p className="tabular-nums font-bold text-ink-primary">
              {formatVnd(summary.partnerPaidTotal)}
            </p>
          </div>
        </div>
      </section>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(CATEGORY_LABELS) as FilterCategory[]).map((cat) => {
          const active = filterCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-accent text-white"
                  : "bento-tile text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      {/* Expense List */}
      {filteredItems.length === 0 ? (
        <div className="bento-tile rounded-[22px] p-6 text-center text-xs text-ink-muted">
          Chưa có khoản chi nào trong mục này. Bấm &ldquo;Ghi chi tiêu&rdquo; để
          thêm mới nhé.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filteredItems.map((item) => (
            <li
              key={item.id}
              className="bento-tile flex items-center justify-between gap-3 rounded-[20px] p-3.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold text-ink-primary">
                    {item.title}
                  </span>
                  <span className="shrink-0 rounded-full bg-paper-soft px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                    {CATEGORY_LABELS[item.category]}
                  </span>
                </div>
                <p className="text-[11px] text-ink-secondary">
                  {item.paidByLabel} trả · {SPLIT_LABELS[item.splitMode]} ·{" "}
                  <span className="tabular-nums">{item.spentDate}</span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="tabular-nums text-sm font-bold text-ink-primary">
                  {formatVnd(item.amount)}
                </span>
                {item.splitMode === "equal" && (
                  <button
                    type="button"
                    onClick={() => void handleToggleSettled(item)}
                    aria-label={
                      item.settled ? "Đánh dấu chưa chia" : "Đánh dấu đã chia xong"
                    }
                    className={`rounded-full p-1 transition-colors ${
                      item.settled
                        ? "text-sage"
                        : "text-ink-muted hover:text-accent"
                    }`}
                  >
                    {item.settled ? (
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    ) : (
                      <Circle className="h-4.5 w-4.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label={`Xóa khoản chi ${item.title}`}
                  className="rounded-full p-1 text-ink-muted transition-colors hover:text-accent"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setFormError(null);
        }}
        title="Ghi khoản chi mới"
      >
        <form
          noValidate
          onSubmit={handleAddExpense}
          className="space-y-3 text-xs"
        >
          <input
            type="text"
            maxLength={140}
            value={titleDraft}
            onChange={(e) => {
              setTitleDraft(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Tên khoản chi (vd: Trà sữa chiều)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1000}
              step={1000}
              value={amountDraft}
              onChange={(e) => {
                setAmountDraft(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Số tiền (đồng)"
              aria-label="Số tiền"
              className="tabular-nums rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
            />
            <select
              aria-label="Nhóm chi tiêu"
              value={categoryDraft}
              onChange={(e) =>
                setCategoryDraft(e.target.value as ExpenseCategory)
              }
              className="rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-xs text-ink-primary"
            >
              <option value="food">Ăn uống</option>
              <option value="date">Hẹn hò</option>
              <option value="gift">Quà tặng</option>
              <option value="travel">Đi lại</option>
              <option value="other">Khác</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Người trả"
              value={paidByDraft}
              onChange={(e) =>
                setPaidByDraft(e.target.value as "me" | "partner")
              }
              className="rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-xs text-ink-primary"
            >
              <option value="me">Bạn trả</option>
              <option value="partner">{partnerLabel} trả</option>
            </select>
            <select
              aria-label="Cách chia"
              value={splitDraft}
              onChange={(e) =>
                setSplitDraft(e.target.value as ExpenseSplitMode)
              }
              className="rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-xs text-ink-primary"
            >
              <option value="equal">Chia đôi 50/50</option>
              <option value="me_treat">Mình mời</option>
              <option value="partner_treat">Người ấy mời</option>
            </select>
          </div>

          <input
            type="date"
            aria-label="Ngày chi"
            value={dateDraft}
            onChange={(e) => setDateDraft(e.target.value)}
            className="tabular-nums w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
          />

          {formError && (
            <p role="alert" className="font-medium text-accent">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                setFormError(null);
              }}
              className="rounded-full px-3.5 py-2 font-medium text-ink-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-accent px-4 py-2 font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : "Lưu khoản chi"}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
