"use client";

import { useState } from "react";
import { Check, Plus, Sparkles, Star } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  calculateDaysUntilDate,
  type FirestoreBucketItem,
  type FirestoreMilestone,
} from "@/lib/domain/dates";
import { toLocalDateKey } from "@/lib/domain/streak";

function formatDisplayDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

interface BucketMilestonePanelProps {
  modeTab: "bucket" | "milestones";
  bucketList: readonly FirestoreBucketItem[];
  milestones: readonly FirestoreMilestone[];
  readOnly: boolean;
  onAddBucket: (input: { title: string; category: string; note: string }) => Promise<void>;
  onToggleBucket: (item: FirestoreBucketItem) => void;
  onAddMilestone: (input: {
    title: string;
    milestoneDate: string;
    isRecurringYearly: boolean;
  }) => Promise<void>;
}

export function BucketMilestonePanel({
  modeTab,
  bucketList,
  milestones,
  readOnly,
  onAddBucket,
  onToggleBucket,
  onAddMilestone,
}: BucketMilestonePanelProps) {
  const [bucketSheetOpen, setBucketSheetOpen] = useState(false);
  const [milestoneSheetOpen, setMilestoneSheetOpen] = useState(false);

  const [bucketTitle, setBucketTitle] = useState("");
  const [bucketNote, setBucketNote] = useState("");
  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState(() => toLocalDateKey(new Date()));
  const [msYearly, setMsYearly] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBucketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onAddBucket({
        title: bucketTitle.trim(),
        category: "Đi chơi",
        note: bucketNote.trim(),
      });
      setBucketTitle("");
      setBucketNote("");
      setBucketSheetOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chưa thêm được ý tưởng.");
    } finally {
      setSaving(false);
    }
  };

  const handleMilestoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onAddMilestone({
        title: msTitle.trim(),
        milestoneDate: msDate,
        isRecurringYearly: msYearly,
      });
      setMsTitle("");
      setMilestoneSheetOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chưa lưu được mốc nhớ.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {modeTab === "bucket" ? (
        <section className="overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-border-hairline p-4 sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-ink-primary">
                Những điều muốn làm cùng nhau
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Đánh dấu trải nghiệm hai đứa đã đi qua.
              </p>
            </div>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setBucketSheetOpen(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(225,29,72,0.2)] hover:bg-accent-hover disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm ý tưởng</span>
            </button>
          </div>

          {bucketList.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-secondary">
              Chưa có ý tưởng nào. Hãy ghi lại điều hai đứa muốn thử sớm nhất.
            </div>
          ) : (
            <ul className="divide-y divide-border-hairline">
              {bucketList.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-4 sm:p-5"
                >
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => onToggleBucket(item)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        item.isDone
                          ? "border-sage bg-sage text-white"
                          : "border-border-strong bg-surface-card"
                      }`}
                    >
                      {item.isDone && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          item.isDone
                            ? "line-through text-ink-muted"
                            : "text-ink-primary"
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {item.note}
                        </p>
                      )}
                    </div>
                  </button>
                  <span className="shrink-0 rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                    {item.category}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-border-hairline p-4 sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-ink-primary">
                Mốc nhớ đặc biệt
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Đếm ngược ngày kỷ niệm và sinh nhật.
              </p>
            </div>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setMilestoneSheetOpen(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(225,29,72,0.2)] hover:bg-accent-hover disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>Thêm mốc nhớ</span>
            </button>
          </div>

          {milestones.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-secondary">
              Chưa có mốc nhớ nào được lưu.
            </div>
          ) : (
            <ul className="divide-y divide-border-hairline">
              {milestones.map((ms) => {
                const countdown = calculateDaysUntilDate(
                  ms.milestoneDate,
                  ms.isRecurringYearly
                );
                return (
                  <li
                    key={ms.id}
                    className="flex items-center justify-between gap-3 p-4 sm:p-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ochre-soft text-ochre">
                        <Star className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-primary">
                          {ms.title}
                        </p>
                        <p className="font-sans tabular-nums text-xs text-ink-secondary">
                          {formatDisplayDate(ms.milestoneDate)}
                          {ms.isRecurringYearly ? " · Lặp hằng năm" : ""}
                        </p>
                      </div>
                    </div>
                    <span className="font-sans tabular-nums shrink-0 rounded-full bg-ochre-soft px-3 py-1 text-xs font-semibold text-ochre">
                      {countdown.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <BottomSheet
        open={bucketSheetOpen}
        onClose={() => setBucketSheetOpen(false)}
        title="Thêm điều muốn làm"
      >
        <form onSubmit={(e) => void handleBucketSubmit(e)} className="space-y-3.5 text-sm">
          <input
            type="text"
            required
            placeholder="Điều hai đứa muốn làm cùng nhau..."
            value={bucketTitle}
            onChange={(e) => setBucketTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
          />
          <input
            type="text"
            placeholder="Ghi chú thêm (không bắt buộc)"
            value={bucketNote}
            onChange={(e) => setBucketNote(e.target.value)}
            className="min-h-[44px] w-full rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
          />
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          <button
            type="submit"
            disabled={saving || readOnly}
            className="min-h-[44px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu ý tưởng"}
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={milestoneSheetOpen}
        onClose={() => setMilestoneSheetOpen(false)}
        title="Thêm mốc nhớ mới"
      >
        <form onSubmit={(e) => void handleMilestoneSubmit(e)} className="space-y-3.5 text-sm">
          <input
            type="text"
            required
            placeholder="Tên mốc nhớ (vd: Kỷ niệm 2 năm)"
            value={msTitle}
            onChange={(e) => setMsTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
          />
          <label className="block space-y-1 text-xs font-semibold text-ink-primary">
            <span>Ngày mốc nhớ</span>
            <input
              type="date"
              required
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm font-normal text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
            />
          </label>
          <label className="flex min-h-[40px] items-center gap-2 text-xs font-medium text-ink-primary">
            <input
              type="checkbox"
              checked={msYearly}
              onChange={(e) => setMsYearly(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>Nhắc lại hằng năm</span>
          </label>
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          <button
            type="submit"
            disabled={saving || readOnly}
            className="min-h-[44px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu mốc nhớ"}
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
