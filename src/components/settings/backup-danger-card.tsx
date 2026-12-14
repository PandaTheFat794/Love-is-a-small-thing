"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Download, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { DangerModals } from "@/components/settings/danger-modals";
import {
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  UNPAIR_CONFIRM_PHRASE,
  buildCoupleExportPayload,
  computeUnpairTiming,
  getRemainingDays,
  isConfirmPhraseMatch,
  triggerJsonDownload,
  type CoupleStatus,
} from "@/lib/domain/safety";
import type { UserSpace } from "@/lib/firebase/pairing";
import {
  cancelCoupleUnpair,
  deleteMyAccountAndData,
  exportCoupleDataFromCloud,
  leaveArchivedCouple,
  requestCoupleUnpair,
} from "@/lib/firebase/safety";
import {
  loadPreviewAnniversaryDate,
  loadPreviewBucketList,
  loadPreviewDatePlans,
  loadPreviewExpenses,
  loadPreviewMemories,
  loadPreviewMessages,
  loadPreviewMilestones,
  loadPreviewMineHandbook,
  loadPreviewNotes,
  loadPreviewSafetyState,
  loadPreviewVisitedPlaces,
  resetPreviewData,
  savePreviewSafetyState,
} from "@/lib/preview/store";

interface BackupDangerCardProps {
  mode: "cloud" | "preview";
  authUid: string | null;
  space: UserSpace | null;
  coupleStatus: CoupleStatus;
  onRefreshSpace: () => Promise<void>;
}

export function BackupDangerCard({
  mode,
  authUid,
  space,
  coupleStatus,
  onRefreshSpace,
}: BackupDangerCardProps) {
  const [dangerOpen, setDangerOpen] = useState(false);
  const [unpairModalOpen, setUnpairModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [unpairPhrase, setUnpairPhrase] = useState("");
  const [deletePhrase, setDeletePhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [previewSafety, setPreviewSafety] = useState(() =>
    mode === "preview" ? loadPreviewSafetyState() : null
  );

  useEffect(() => {
    if (mode !== "preview") return;
    const sync = () => setPreviewSafety(loadPreviewSafetyState());
    window.addEventListener("smallthing:safety-changed", sync);
    return () => window.removeEventListener("smallthing:safety-changed", sync);
  }, [mode]);

  const effectiveStatus =
    mode === "preview" ? previewSafety?.status ?? "active" : coupleStatus;
  const unpairDeadline =
    mode === "preview"
      ? previewSafety?.unpairEffectiveAtMs ?? null
      : space?.unpairEffectiveAtMs ?? space?.unpairEffectiveAt ?? null;

  const handleDownloadBackup = async () => {
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      if (mode === "cloud" && space) {
        const payload = await exportCoupleDataFromCloud(space);
        triggerJsonDownload(payload);
      } else {
        const safety = loadPreviewSafetyState();
        const payload = buildCoupleExportPayload({
          viewerUid: "preview-me",
          mode: "preview",
          couple: {
            id: "preview-couple",
            status: safety.status,
            anniversaryDate: loadPreviewAnniversaryDate(),
            unpairEffectiveAt: safety.unpairEffectiveAt,
            archiveExpiresAt: safety.archiveExpiresAt,
          },
          handbooks: { mine: loadPreviewMineHandbook(), partner: null },
          partnerNotes: loadPreviewNotes(),
          memories: loadPreviewMemories(),
          visitedPlaces: loadPreviewVisitedPlaces(),
          messages: loadPreviewMessages(),
          datePlans: loadPreviewDatePlans(),
          bucketList: loadPreviewBucketList(),
          milestones: loadPreviewMilestones(),
          expenses: loadPreviewExpenses(),
        });
        triggerJsonDownload(payload);
      }
      setStatusMsg("Đã tải xuống tệp sao lưu dữ liệu.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa xuất được bản sao lưu."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmUnpair = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!isConfirmPhraseMatch(unpairPhrase, UNPAIR_CONFIRM_PHRASE)) {
      setModalError(`Vui lòng nhập chính xác cụm từ "${UNPAIR_CONFIRM_PHRASE}".`);
      return;
    }
    setBusy(true);
    try {
      if (mode === "cloud" && space && authUid) {
        await requestCoupleUnpair(space.coupleId, authUid);
        await onRefreshSpace();
      } else {
        const timing = computeUnpairTiming();
        const next = {
          status: "unpair_pending" as const,
          unpairEffectiveAt: timing.unpairEffectiveAt,
          unpairEffectiveAtMs: timing.unpairEffectiveAtMs,
          archiveExpiresAt: null,
          archiveExpiresAtMs: null,
        };
        savePreviewSafetyState(next);
        setPreviewSafety(next);
        window.dispatchEvent(new Event("smallthing:safety-changed"));
      }
      setUnpairPhrase("");
      setUnpairModalOpen(false);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không gửi được yêu cầu tách."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCancelUnpair = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === "cloud" && space) {
        await cancelCoupleUnpair(space.coupleId);
        await onRefreshSpace();
      } else {
        const reset = {
          status: "active" as const,
          unpairEffectiveAt: null,
          unpairEffectiveAtMs: null,
          archiveExpiresAt: null,
          archiveExpiresAtMs: null,
        };
        savePreviewSafetyState(reset);
        setPreviewSafety(reset);
        window.dispatchEvent(new Event("smallthing:safety-changed"));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không hủy được yêu cầu tách.");
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveArchived = async () => {
    if (!space || !authUid || busy) return;
    setError(null);
    setBusy(true);
    try {
      await leaveArchivedCouple(space.coupleId, authUid);
      await onRefreshSpace();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa rời được không gian đã lưu trữ."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!isConfirmPhraseMatch(deletePhrase, DELETE_ACCOUNT_CONFIRM_PHRASE)) {
      setModalError(
        `Vui lòng nhập chính xác cụm từ "${DELETE_ACCOUNT_CONFIRM_PHRASE}".`
      );
      return;
    }
    if (mode !== "cloud" || !authUid) return;

    setBusy(true);
    try {
      await deleteMyAccountAndData(authUid);
      setDeletePhrase("");
      setDeleteModalOpen(false);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không thể xóa tài khoản lúc này."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section
        aria-label="Sao lưu và quản lý không gian"
        className="divide-y divide-border-hairline overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
      >
        <div className="space-y-3 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-ink-primary">
            Sao lưu dữ liệu
          </h2>
          <p className="text-xs text-ink-secondary">
            Tải toàn bộ ghi chú, kỷ niệm, chi tiêu và lịch hẹn về thiết bị của bạn.
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDownloadBackup()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-border-hairline bg-surface-card px-4 py-2 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-accent" />
              <span>Tải bản sao lưu</span>
            </button>

            {mode === "preview" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  resetPreviewData();
                  setStatusMsg("Đã nạp lại toàn bộ dữ liệu mẫu.");
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4 text-ink-secondary" />
                <span>Khôi phục dữ liệu mẫu</span>
              </button>
            )}
          </div>

          {statusMsg && (
            <p role="status" className="text-xs font-semibold text-sage">
              {statusMsg}
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {error}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <button
            type="button"
            aria-expanded={dangerOpen}
            onClick={() => setDangerOpen((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-danger"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              <span>Khu vực nhạy cảm (Tách không gian & Xóa tài khoản)</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                dangerOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dangerOpen && (
            <div className="mt-4 space-y-3 border-t border-border-hairline pt-4">
              {effectiveStatus === "archived" ? (
                <div className="space-y-2 rounded-[16px] bg-surface-subtle p-3.5">
                  <p className="text-xs text-ink-secondary">
                    Không gian này đang ở trạng thái lưu trữ 30 ngày (chỉ đọc).
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleLeaveArchived()}
                    className="min-h-[44px] rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-ink-muted"
                  >
                    Rời không gian đã lưu trữ
                  </button>
                </div>
              ) : effectiveStatus === "unpair_pending" ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-ochre-soft p-3.5 text-xs text-ochre">
                  <span>
                    Đang trong 7 ngày suy nghĩ lại (còn {getRemainingDays(unpairDeadline)} ngày).
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCancelUnpair()}
                    className="min-h-[38px] rounded-full bg-surface-card px-3.5 py-1.5 font-semibold text-ink-primary"
                  >
                    Hủy tách
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setModalError(null);
                    setUnpairModalOpen(true);
                  }}
                  className="min-h-[44px] w-full rounded-full border border-danger/30 bg-danger-soft px-4 py-2 text-xs font-semibold text-danger hover:bg-danger hover:text-white"
                >
                  Yêu cầu tách không gian
                </button>
              )}

              <button
                type="button"
                disabled={mode !== "cloud"}
                onClick={() => {
                  setModalError(null);
                  setDeleteModalOpen(true);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-border-hairline bg-surface-card px-4 py-2 text-xs font-semibold text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>Xóa vĩnh viễn tài khoản</span>
              </button>
            </div>
          )}
        </div>
      </section>

      <DangerModals
        unpairOpen={unpairModalOpen}
        onCloseUnpair={() => setUnpairModalOpen(false)}
        unpairPhrase={unpairPhrase}
        onUnpairPhraseChange={setUnpairPhrase}
        onSubmitUnpair={handleConfirmUnpair}
        deleteOpen={deleteModalOpen}
        onCloseDelete={() => setDeleteModalOpen(false)}
        deletePhrase={deletePhrase}
        onDeletePhraseChange={setDeletePhrase}
        onSubmitDelete={handleConfirmDeleteAccount}
        busy={busy}
        modalError={modalError}
      />
    </>
  );
}
