"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { NoteEditorSheet } from "@/components/handbook/note-editor-sheet";
import { PartnerNotesPanel } from "@/components/handbook/partner-notes-panel";
import { ProfileEditorSheet } from "@/components/handbook/profile-editor-sheet";
import { ProfileLedger } from "@/components/handbook/profile-ledger";
import { useSpace } from "@/components/providers/space-provider";
import {
  createEmptyHandbook,
  type HandbookProfile,
  type PartnerNote,
  type PartnerNoteInput,
} from "@/lib/domain/handbook";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import {
  createPartnerNote,
  deletePartnerNote,
  loadCoupleHandbooks,
  loadVisiblePartnerNotes,
  saveMyHandbook,
  updatePartnerNote,
} from "@/lib/firebase/handbook";
import {
  PREVIEW_PARTNER_HANDBOOK,
  PREVIEW_UPDATED_EVENT,
  loadPreviewMineHandbook,
  loadPreviewNotes,
  loadPreviewPartnerAvatar,
  savePreviewMineHandbook,
  savePreviewNotes,
} from "@/lib/preview/store";

export function HandbookWorkspace() {
  const { mode, space, coupleStatus, viewerProfile, partnerName } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [activeTab, setActiveTab] = useState<"partner" | "mine">("partner");
  const [mine, setMine] = useState<HandbookProfile>(() =>
    createEmptyHandbook(viewerProfile.displayName)
  );
  const [partner, setPartner] = useState<HandbookProfile | null>(null);
  const [notes, setNotes] = useState<PartnerNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [noteSheetOpen, setNoteSheetOpen] = useState(false);

  const syncPreview = useCallback(() => {
    setMine(loadPreviewMineHandbook());
    setPartner({
      ...PREVIEW_PARTNER_HANDBOOK,
      avatarDataUrl: loadPreviewPartnerAvatar(),
    });
    setNotes(loadPreviewNotes());
    setLoading(false);
    setError(null);
  }, []);

  const loadCloud = useCallback(async () => {
    if (!space) return;
    setLoading(true);
    setError(null);
    try {
      const [hb, visibleNotes] = await Promise.all([
        loadCoupleHandbooks(
          space.coupleId,
          viewerProfile.uid,
          viewerProfile.displayName,
          space.nickname
        ),
        loadVisiblePartnerNotes(space.coupleId, viewerProfile.uid),
      ]);
      setMine(hb.mine);
      setPartner(hb.partner);
      setNotes(visibleNotes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được dữ liệu sổ tay. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [space, viewerProfile.displayName, viewerProfile.uid]);

  useEffect(() => {
    if (mode === "loading") {
      setLoading(true);
      return;
    }
    if (mode === "preview") {
      syncPreview();
      window.addEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
      return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
    }
    if (!space) {
      setMine(createEmptyHandbook(viewerProfile.displayName));
      setPartner(null);
      setNotes([]);
      setLoading(false);
      return;
    }
    void loadCloud();
  }, [loadCloud, mode, space, syncPreview, viewerProfile.displayName]);

  const handleSaveProfile = async (next: HandbookProfile) => {
    if (mode === "cloud" && space) {
      const saved = await saveMyHandbook(space.coupleId, viewerProfile.uid, next);
      setMine(saved);
      return;
    }
    savePreviewMineHandbook(next);
  };

  const handleCreateNote = async (input: PartnerNoteInput) => {
    if (mode === "cloud" && space) {
      const created = await createPartnerNote(
        space.coupleId,
        viewerProfile.uid,
        input
      );
      setNotes((prev) => [created, ...prev]);
      return;
    }
    const now = new Date();
    const created: PartnerNote = {
      id: `preview-note-${Date.now()}`,
      authorId: "preview-me",
      category: input.category,
      title: input.title,
      content: input.content,
      isSecret: input.isSecret,
      date: `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`,
      createdAtMs: now.getTime(),
    };
    savePreviewNotes([created, ...notes]);
  };

  const handleToggleSecret = async (note: PartnerNote) => {
    const nextSecret = !note.isSecret;
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await updatePartnerNote(space.coupleId, note.id, { isSecret: nextSecret });
        setNotes((prev) =>
          prev.map((n) => (n.id === note.id ? { ...n, isSecret: nextSecret } : n))
        );
        return;
      }
      savePreviewNotes(
        notes.map((n) => (n.id === note.id ? { ...n, isSecret: nextSecret } : n))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa đổi được chế độ riêng tư."
      );
    }
  };

  const handleDeleteNote = async (note: PartnerNote) => {
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await deletePartnerNote(space.coupleId, note.id);
        setNotes((prev) => prev.filter((n) => n.id !== note.id));
        return;
      }
      savePreviewNotes(notes.filter((n) => n.id !== note.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không xóa được ghi chú lúc này."
      );
    }
  };

  if (mode === "loading" || loading) {
    return (
      <div aria-label="Đang tải sổ tay" className="space-y-5">
        <div className="h-10 w-44 animate-pulse rounded-full bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded-full bg-surface-subtle" />
        <div className="h-56 animate-pulse rounded-[26px] bg-surface-subtle" />
        <div className="h-44 animate-pulse rounded-[24px] bg-surface-subtle" />
      </div>
    );
  }

  const shownProfile = activeTab === "partner" ? partner : mine;
  const canEditShownProfile = activeTab === "mine";
  const partnerLabel = partner?.name?.trim() || partnerName;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          Sổ tay về nhau
        </h1>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Dị ứng, món tủ, địa chỉ và những điều nhỏ bạn ghi nhớ.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadCloud()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <ProfileLedger
        activeTab={activeTab}
        onTabChange={setActiveTab}
        partnerLabel={partnerLabel}
        profile={shownProfile}
        canEdit={canEditShownProfile}
        readOnly={readOnly}
        onEdit={() => setEditProfileOpen(true)}
      />

      <PartnerNotesPanel
        notes={notes}
        viewerUid={viewerProfile.uid}
        isPreview={mode === "preview"}
        readOnly={readOnly}
        onOpenCreate={() => setNoteSheetOpen(true)}
        onToggleSecret={handleToggleSecret}
        onDelete={handleDeleteNote}
      />

      <ProfileEditorSheet
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        initialProfile={mine}
        readOnly={readOnly}
        onSave={handleSaveProfile}
      />

      <NoteEditorSheet
        open={noteSheetOpen}
        onClose={() => setNoteSheetOpen(false)}
        readOnly={readOnly}
        onCreate={handleCreateNote}
      />
    </div>
  );
}
