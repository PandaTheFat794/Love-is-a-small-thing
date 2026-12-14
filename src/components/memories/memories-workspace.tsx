"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
} from "lucide-react";
import { MemoryComposerSheet } from "@/components/memories/memory-composer-sheet";
import { PhotoGallery } from "@/components/memories/photo-gallery";
import { PhotoSwipeViewer } from "@/components/memories/photo-swipe-viewer";
import { PlaceComposerSheet } from "@/components/memories/place-composer-sheet";
import { VisitedPlacesMap } from "@/components/memories/visited-places-map";
import { useSpace } from "@/components/providers/space-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  type FirestoreMemory,
  type FirestoreVisitedPlace,
  type MemoryInput,
  type VisitedPlaceInput,
} from "@/lib/domain/memories";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import {
  addMemoryComment,
  createMemory,
  createVisitedPlace,
  loadVisitedPlaces,
  loadVisibleMemories,
  toggleMemoryReaction,
} from "@/lib/firebase/memories";
import { recordCloudStreakActivity } from "@/lib/firebase/space-sync";
import {
  PREVIEW_UPDATED_EVENT,
  loadPreviewMemories,
  loadPreviewVisitedPlaces,
  recordPreviewStreakActivity,
  savePreviewMemories,
  savePreviewVisitedPlaces,
} from "@/lib/preview/store";

type MemoriesTab = "gallery" | "map";

export function MemoriesWorkspace() {
  const { mode, space, coupleStatus, viewerProfile } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [activeTab, setActiveTab] = useState<MemoriesTab>("gallery");
  const [galleryView, setGalleryView] = useState<"swipe" | "grid">("swipe");
  const [activeIndex, setActiveIndex] = useState(0);
  const [memories, setMemories] = useState<FirestoreMemory[]>([]);
  const [places, setPlaces] = useState<FirestoreVisitedPlace[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState("");
  const [photoDialogPlace, setPhotoDialogPlace] =
    useState<FirestoreVisitedPlace | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [placeComposerOpen, setPlaceComposerOpen] = useState(false);

  const syncPreview = useCallback(() => {
    const nextMemories = loadPreviewMemories();
    const nextPlaces = loadPreviewVisitedPlaces();
    setMemories(nextMemories);
    setPlaces(nextPlaces);
    setSelectedPlaceId((prev) => prev || nextPlaces[0]?.id || "");
    setLoading(false);
    setError(null);
  }, []);

  const loadCloud = useCallback(async () => {
    if (!space) return;
    setLoading(true);
    setError(null);
    try {
      const [loadedMemories, loadedPlaces] = await Promise.all([
        loadVisibleMemories(space.coupleId, viewerProfile.uid),
        loadVisitedPlaces(space.coupleId),
      ]);
      setMemories(
        [...loadedMemories].sort((a, b) => b.createdAtMs - a.createdAtMs)
      );
      setPlaces(loadedPlaces);
      setSelectedPlaceId((prev) => prev || loadedPlaces[0]?.id || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được kỷ niệm lúc này. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [space, viewerProfile.uid]);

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
      setMemories([]);
      setPlaces([]);
      setLoading(false);
      return;
    }
    void loadCloud();
  }, [loadCloud, mode, space, syncPreview]);

  const handleCreateMemory = async (input: MemoryInput) => {
    if (mode === "cloud" && space) {
      const created = await createMemory(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        "",
        input
      );
      await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      setMemories((prev) => [created, ...prev]);
      setActiveIndex(0);
      return;
    }

    const now = new Date();
    const created: FirestoreMemory = {
      id: `preview-mem-${Date.now()}`,
      authorId: viewerProfile.uid,
      authorName: viewerProfile.displayName,
      authorAvatar: "",
      date: `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`,
      title: input.title,
      content: input.content,
      location: input.location,
      images: input.images,
      isPrivate: input.isPrivate,
      reactionsByUser: {},
      comments: [],
      createdAtMs: now.getTime(),
    };
    savePreviewMemories([created, ...memories]);
    recordPreviewStreakActivity();
    setActiveIndex(0);
  };

  const handleReact = async (memory: FirestoreMemory, emoji: string) => {
    setError(null);
    const current = memory.reactionsByUser[viewerProfile.uid];
    const nextEmoji = current === emoji ? null : emoji;
    const nextMap = { ...memory.reactionsByUser };
    if (nextEmoji === null) delete nextMap[viewerProfile.uid];
    else nextMap[viewerProfile.uid] = nextEmoji;

    try {
      if (mode === "cloud" && space) {
        await toggleMemoryReaction(
          space.coupleId,
          memory.id,
          viewerProfile.uid,
          nextEmoji
        );
        setMemories((prev) =>
          prev.map((m) =>
            m.id === memory.id ? { ...m, reactionsByUser: nextMap } : m
          )
        );
        return;
      }

      savePreviewMemories(
        memories.map((m) =>
          m.id === memory.id ? { ...m, reactionsByUser: nextMap } : m
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa thả được cảm xúc lúc này."
      );
    }
  };

  const handleComment = async (memory: FirestoreMemory, text: string) => {
    setError(null);
    try {
      if (mode === "cloud" && space) {
        const item = await addMemoryComment(
          space.coupleId,
          memory.id,
          viewerProfile.uid,
          viewerProfile.displayName,
          text
        );
        setMemories((prev) =>
          prev.map((m) =>
            m.id === memory.id ? { ...m, comments: [...m.comments, item] } : m
          )
        );
        return;
      }

      const comment = {
        id: `c-${Date.now()}`,
        authorId: viewerProfile.uid,
        author: viewerProfile.displayName,
        text,
        createdAtMs: Date.now(),
      };
      savePreviewMemories(
        memories.map((m) =>
          m.id === memory.id ? { ...m, comments: [...m.comments, comment] } : m
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa gửi được bình luận lúc này."
      );
    }
  };

  const handleCreatePlace = async (input: VisitedPlaceInput) => {
    if (mode === "cloud" && space) {
      const created = await createVisitedPlace(
        space.coupleId,
        viewerProfile.uid,
        input
      );
      setPlaces((prev) => [created, ...prev]);
      setSelectedPlaceId(created.id);
      setPhotoDialogPlace(created);
      return;
    }
    const now = new Date();
    const created: FirestoreVisitedPlace = {
      id: `preview-place-${Date.now()}`,
      createdBy: viewerProfile.uid,
      name: input.name,
      category: input.category,
      address: input.address || input.name,
      lat: input.lat,
      lng: input.lng,
      photo: input.photo,
      visitedDate: "Hôm nay",
      rating: input.rating,
      note: input.note || "Địa điểm mới lưu của hai đứa.",
      mapsQuery: input.mapsQuery || input.name,
      createdAtMs: now.getTime(),
    };
    savePreviewVisitedPlaces([created, ...places]);
    setSelectedPlaceId(created.id);
    setPhotoDialogPlace(created);
  };

  if (mode === "loading" || loading) {
    return (
      <div aria-label="Đang tải kỷ niệm" className="space-y-4">
        <div className="h-10 w-44 animate-pulse rounded-full bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded-full bg-surface-subtle" />
        <div className="h-[440px] animate-pulse rounded-[28px] bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-sans text-[22px] font-bold tracking-[-0.02em] text-ink-primary">
            Kỷ niệm
          </h1>
          <p className="mt-0.5 truncate text-xs text-ink-secondary">
            Khung hình riêng của hai người
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => (mode === "cloud" ? void loadCloud() : syncPreview())}
            aria-label="Làm mới"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={readOnly}
            onClick={() => setComposerOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(225,29,72,0.24)] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
          >
            <Camera className="h-4 w-4" />
            <span>Đăng ảnh</span>
          </button>
        </div>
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

      <div
        role="tablist"
        aria-label="Chế độ xem kỷ niệm"
        className="grid grid-cols-2 gap-1 rounded-full bg-surface-subtle/90 p-1"
      >
        {(
          [
            ["gallery", "Thư viện"],
            ["map", "Bản đồ"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`min-h-[38px] rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              activeTab === id
                ? "bg-surface-card text-ink-primary shadow-[0_2px_8px_rgba(17,24,39,0.08)]"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "gallery" && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-1.5">
            {(
              [
                ["swipe", "Lướt ảnh"],
                ["grid", "Lưới ảnh"],
              ] as const
            ).map(([viewId, label]) => (
              <button
                key={viewId}
                type="button"
                aria-pressed={galleryView === viewId}
                onClick={() => setGalleryView(viewId)}
                className={`min-h-[32px] rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  galleryView === viewId
                    ? "bg-accent-soft text-accent-ink"
                    : "border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {galleryView === "swipe" ? (
            <PhotoSwipeViewer
              memories={memories}
              activeIndex={activeIndex}
              viewerUid={viewerProfile.uid}
              readOnly={readOnly}
              onChangeIndex={setActiveIndex}
              onReact={handleReact}
              onComment={handleComment}
            />
          ) : (
            <PhotoGallery
              memories={memories}
              onSelectMemory={(index) => {
                setActiveIndex(index);
                setGalleryView("swipe");
              }}
            />
          )}
        </div>
      )}

      {activeTab === "map" && (
        <div className="space-y-4">
          <VisitedPlacesMap
            places={places}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
            onOpenPhoto={(id) => {
              const found = places.find((p) => p.id === id);
              if (found) setPhotoDialogPlace(found);
            }}
          />

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans text-[17px] font-semibold text-ink-primary">
                Địa điểm đã ghé ({places.length})
              </h2>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => setPlaceComposerOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-primary shadow-[0_2px_10px_rgba(17,24,39,0.06)] hover:bg-surface-subtle disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5 text-accent" />
                <span>Lưu chỗ</span>
              </button>
            </div>

            {places.length === 0 ? (
              <div className="rounded-[22px] bg-surface-card p-6 text-center text-xs text-ink-secondary shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
                Chưa có địa điểm nào được ghim trên bản đồ.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {places.map((place) => (
                  <li key={place.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlaceId(place.id);
                        setPhotoDialogPlace(place);
                      }}
                      className={`flex w-full items-center gap-3.5 rounded-[22px] bg-surface-card p-3.5 text-left shadow-[0_4px_20px_rgba(17,24,39,0.05)] transition-transform active:scale-[0.99] ${
                        selectedPlaceId === place.id
                          ? "ring-2 ring-accent/35"
                          : ""
                      }`}
                    >
                      <img
                        src={place.photo}
                        alt={place.name}
                        className="h-14 w-14 shrink-0 rounded-[14px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-primary">
                          {place.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-secondary">
                          <MapPin className="h-3 w-3 shrink-0 text-accent" />
                          <span className="truncate">{place.address}</span>
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <MemoryComposerSheet
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        readOnly={readOnly}
        onCreate={handleCreateMemory}
      />

      <PlaceComposerSheet
        open={placeComposerOpen}
        onClose={() => setPlaceComposerOpen(false)}
        readOnly={readOnly}
        onCreate={handleCreatePlace}
      />

      <BottomSheet
        open={Boolean(photoDialogPlace)}
        onClose={() => setPhotoDialogPlace(null)}
        title={photoDialogPlace ? `Ảnh tại ${photoDialogPlace.name}` : "Địa điểm"}
      >
        {photoDialogPlace && (
          <div className="space-y-3.5 text-sm">
            <img
              src={photoDialogPlace.photo}
              alt={photoDialogPlace.name}
              className="aspect-[4/3] w-full rounded-[20px] object-cover"
            />
            <p className="text-xs text-ink-secondary">{photoDialogPlace.address}</p>
            <p className="text-sm leading-relaxed text-ink-primary">
              {photoDialogPlace.note}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                photoDialogPlace.mapsQuery || photoDialogPlace.name
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Chỉ đường</span>
            </a>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
