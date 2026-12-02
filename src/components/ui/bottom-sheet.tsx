"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="sheet-backdrop-enter absolute inset-0 bg-ink-primary/35 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-panel-enter pb-safe relative flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-[28px] border-t border-paper-border bg-paper-surface px-5 pt-3 shadow-[0_-16px_40px_-20px_rgba(28,25,23,0.28)]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-paper-border-strong"
        />
        <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
          <h2 className="font-serif text-[18px] font-semibold text-ink-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-paper-soft hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain pb-3">{children}</div>
      </div>
    </div>,
    document.body
  );
}
