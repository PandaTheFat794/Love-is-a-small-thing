"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { toLocalDateKey } from "@/lib/domain/streak";

interface DatePlanSheetProps {
  open: boolean;
  onClose: () => void;
  readOnly: boolean;
  onCreate: (input: {
    title: string;
    location: string;
    date: string;
    time: string;
  }) => Promise<void>;
}

export function DatePlanSheet({
  open,
  onClose,
  readOnly,
  onCreate,
}: DatePlanSheetProps) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState(() => toLocalDateKey(new Date()));
  const [time, setTime] = useState("19:00");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onCreate({
        title: title.trim(),
        location: location.trim(),
        date,
        time,
      });
      setTitle("");
      setLocation("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa tạo được buổi hẹn mới."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Lên lịch buổi hẹn mới">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Tên buổi hẹn</span>
          <input
            type="text"
            required
            placeholder="Ví dụ: Xem phim tối thứ 6"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Địa điểm</span>
          <input
            type="text"
            placeholder="Quận, rạp phim hoặc quán hẹn..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Ngày hẹn</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Giờ hẹn</span>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || readOnly}
          className="min-h-[44px] w-full rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {saving ? "Đang lưu..." : "Lưu lịch hẹn"}
        </button>
      </form>
    </BottomSheet>
  );
}
