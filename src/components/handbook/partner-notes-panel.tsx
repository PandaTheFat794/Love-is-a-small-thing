"use client";

import { useState } from "react";
import { Lock, Plus, Trash2, Users } from "lucide-react";
import {
  NOTE_CATEGORIES,
  NOTE_CATEGORY_LABELS,
  canEditPartnerNote,
  type NoteCategory,
  type PartnerNote,
} from "@/lib/domain/handbook";

interface PartnerNotesPanelProps {
  notes: readonly PartnerNote[];
  viewerUid: string;
  isPreview: boolean;
  readOnly: boolean;
  onOpenCreate: () => void;
  onToggleSecret: (note: PartnerNote) => Promise<void>;
  onDelete: (note: PartnerNote) => Promise<void>;
}

export function PartnerNotesPanel({
  notes,
  viewerUid,
  isPreview,
  readOnly,
  onOpenCreate,
  onToggleSecret,
  onDelete,
}: PartnerNotesPanelProps) {
  const [filter, setFilter] = useState<NoteCategory | "all">("all");
  const filtered =
    filter === "all" ? notes : notes.filter((n) => n.category === filter);

  return (
    <section aria-label="Ghi chú nhỏ về người ấy" className="space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-sans text-[17px] font-semibold text-ink-primary">
            Ghi chú nhỏ về người ấy
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Thói quen, món thích hoặc ý tưởng quà tặng.
          </p>
        </div>
        <button
          type="button"
          disabled={readOnly}
          onClick={onOpenCreate}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(225,29,72,0.24)] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Thêm ghi chú</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 pb-1">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            filter === "all"
              ? "bg-accent text-white"
              : "border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
          }`}
        >
          Tất cả ({notes.length})
        </button>
        {NOTE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === cat
                ? "bg-accent text-white"
                : "border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {NOTE_CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[24px] border border-border-hairline bg-surface-card p-6 text-center shadow-[0_4px_20px_rgba(17,24,39,0.04)]">
          <p className="font-sans text-base font-semibold text-ink-primary">
            Chưa có ghi chú nào
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Viết điều đầu tiên bạn để ý về người ấy để nhớ thật lâu.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((note) => {
            const canModify = isPreview || canEditPartnerNote(note, viewerUid);
            return (
              <li
                key={note.id}
                className="space-y-2.5 rounded-[22px] border border-border-hairline bg-surface-card p-4 shadow-[0_4px_20px_rgba(17,24,39,0.04)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-medium text-ink-secondary">
                      {NOTE_CATEGORY_LABELS[note.category]}
                    </span>
                    <span className="font-sans tabular-nums text-ink-muted">
                      {note.date}
                    </span>
                    <span
                      aria-label={
                        note.isSecret
                          ? "Bí mật (chỉ mình tôi thấy)"
                          : "Chia sẻ cho người ấy"
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                        note.isSecret
                          ? "bg-accent-soft text-accent-ink"
                          : "bg-sage-soft text-sage"
                      }`}
                    >
                      {note.isSecret ? (
                        <Lock className="h-3 w-3" />
                      ) : (
                        <Users className="h-3 w-3" />
                      )}
                      <span>{note.isSecret ? "Bí mật" : "Chia sẻ"}</span>
                    </span>
                  </div>

                  {canModify && (
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => void onDelete(note)}
                      aria-label="Xóa ghi chú"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="font-sans text-[15px] font-semibold leading-snug text-ink-primary">
                    {note.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    {note.content}
                  </p>
                </div>

                {canModify && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => void onToggleSecret(note)}
                      aria-label="Đổi chế độ riêng tư"
                      className="inline-flex min-h-[32px] items-center rounded-full bg-surface-subtle px-3 py-1 text-[11px] font-semibold text-ink-secondary transition-colors hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {note.isSecret ? "Chia sẻ" : "Giữ riêng"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
