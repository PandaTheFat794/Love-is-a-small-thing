"use client";

import { Lock } from "lucide-react";
import {
  normalizeMemoryImages,
  type FirestoreMemory,
} from "@/lib/domain/memories";

interface PhotoGalleryProps {
  memories: readonly FirestoreMemory[];
  onSelectMemory: (index: number) => void;
}

export function PhotoGallery({
  memories,
  onSelectMemory,
}: PhotoGalleryProps) {
  if (memories.length === 0) {
    return (
      <div className="rounded-[24px] bg-surface-card p-8 text-center shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
        <p className="font-sans text-base font-semibold text-ink-primary">
          Thư viện ảnh đang trống
        </p>
        <p className="mt-1 text-xs text-ink-secondary">
          Ảnh từ mỗi kỷ niệm sẽ được xếp gọn gàng tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {memories.map((memory, index) => {
        const photos = normalizeMemoryImages(memory);
        const cover = photos[0];
        if (!cover) return null;
        return (
          <button
            key={memory.id}
            type="button"
            onClick={() => onSelectMemory(index)}
            className="overflow-hidden rounded-[22px] bg-surface-card text-left shadow-[0_6px_22px_rgba(17,24,39,0.06)] transition-transform active:scale-[0.98]"
          >
            <div className="relative aspect-[4/5] w-full bg-surface-subtle">
              <img
                src={cover}
                alt={memory.title}
                className="h-full w-full object-cover"
              />
              {photos.length > 1 && (
                <span className="font-mono tabular-nums absolute top-2.5 right-2.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                  {photos.length} ảnh
                </span>
              )}
              {memory.isPrivate && (
                <span
                  aria-label="Kỷ niệm riêng tư"
                  className="absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md"
                >
                  <Lock className="h-3 w-3" />
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="font-sans line-clamp-2 text-[13px] font-semibold leading-snug text-ink-primary">
                {memory.title}
              </p>
              <p className="font-sans tabular-nums mt-1 text-[11px] text-ink-muted">
                {memory.date}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
