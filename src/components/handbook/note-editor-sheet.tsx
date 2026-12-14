"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  NOTE_CATEGORIES,
  NOTE_CATEGORY_LABELS,
  type NoteCategory,
  type PartnerNoteInput,
} from "@/lib/domain/handbook";

interface NoteEditorSheetProps {
  open: boolean;
  onClose: () => void;
  readOnly: boolean;
  onCreate: (input: PartnerNoteInput) => Promise<void>;
}

export function NoteEditorSheet({
  open,
  onClose,
  readOnly,
  onCreate,
}: NoteEditorSheetProps) {
  const [category, setCategory] = useState<NoteCategory>("small_habit");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSecret, setIsSecret] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onCreate({
        category,
        title: title.trim(),
        content: content.trim(),
        isSecret,
      });
      setTitle("");
      setContent("");
      setIsSecret(true);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa lưu được ghi chú mới."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Thêm ghi chú mới"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <div className="flex flex-wrap gap-2">
          {NOTE_CATEGORIES.map((cat) => (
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
              {NOTE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Tiêu đề</span>
          <input
            type="text"
            required
            placeholder="Tiêu đề (vd: Cỡ nhẫn ngón áp út)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Nội dung chi tiết</span>
          <textarea
            required
            rows={3}
            placeholder="Ghi chú chi tiết về người ấy..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="flex min-h-[44px] items-center gap-2.5 text-xs font-medium text-ink-primary">
          <input
            type="checkbox"
            checked={isSecret}
            onChange={(e) => setIsSecret(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent-primary)]"
          />
          <span>Bí mật (chỉ mình tôi thấy)</span>
        </label>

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
          {saving ? "Đang lưu..." : "Lưu ghi chú"}
        </button>
      </form>
    </BottomSheet>
  );
}
