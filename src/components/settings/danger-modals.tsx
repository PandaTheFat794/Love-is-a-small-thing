"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  UNPAIR_CONFIRM_PHRASE,
} from "@/lib/domain/safety";

interface DangerModalsProps {
  unpairOpen: boolean;
  onCloseUnpair: () => void;
  unpairPhrase: string;
  onUnpairPhraseChange: (val: string) => void;
  onSubmitUnpair: (e: React.FormEvent) => Promise<void>;
  deleteOpen: boolean;
  onCloseDelete: () => void;
  deletePhrase: string;
  onDeletePhraseChange: (val: string) => void;
  onSubmitDelete: (e: React.FormEvent) => Promise<void>;
  busy: boolean;
  modalError: string | null;
}

export function DangerModals({
  unpairOpen,
  onCloseUnpair,
  unpairPhrase,
  onUnpairPhraseChange,
  onSubmitUnpair,
  deleteOpen,
  onCloseDelete,
  deletePhrase,
  onDeletePhraseChange,
  onSubmitDelete,
  busy,
  modalError,
}: DangerModalsProps) {
  return (
    <>
      <BottomSheet
        open={unpairOpen}
        onClose={onCloseUnpair}
        title="Tách không gian chung"
      >
        <form
          onSubmit={(e) => void onSubmitUnpair(e)}
          className="space-y-3.5 text-sm"
        >
          <p className="text-xs leading-relaxed text-ink-secondary">
            Hai bạn sẽ có 7 ngày suy nghĩ lại trước khi không gian chuyển sang chế độ lưu trữ 30 ngày.
          </p>
          <label
            htmlFor="unpair-phrase-input"
            className="block text-xs font-semibold text-ink-primary"
          >
            Nhập cụm từ xác nhận tách không gian ({UNPAIR_CONFIRM_PHRASE})
          </label>
          <input
            id="unpair-phrase-input"
            type="text"
            placeholder={UNPAIR_CONFIRM_PHRASE}
            value={unpairPhrase}
            onChange={(e) => onUnpairPhraseChange(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm text-ink-primary"
          />
          {modalError && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {modalError}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] w-full rounded-[10px] bg-danger px-4 py-2.5 text-xs font-semibold text-white"
          >
            Xác nhận tách (7 ngày)
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={deleteOpen}
        onClose={onCloseDelete}
        title="Xóa tài khoản"
      >
        <form
          onSubmit={(e) => void onSubmitDelete(e)}
          className="space-y-3.5 text-sm"
        >
          <p className="text-xs leading-relaxed text-ink-secondary">
            Toàn bộ ghi chú, kỷ niệm và tin nhắn do bạn tạo sẽ bị xóa khỏi tài khoản.
          </p>
          <label
            htmlFor="delete-phrase-input"
            className="block text-xs font-semibold text-ink-primary"
          >
            Nhập cụm từ xác nhận xóa tài khoản ({DELETE_ACCOUNT_CONFIRM_PHRASE})
          </label>
          <input
            id="delete-phrase-input"
            type="text"
            placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
            value={deletePhrase}
            onChange={(e) => onDeletePhraseChange(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm text-ink-primary"
          />
          {modalError && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {modalError}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] w-full rounded-[10px] bg-danger px-4 py-2.5 text-xs font-semibold text-white"
          >
            Xác nhận xóa tài khoản
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
