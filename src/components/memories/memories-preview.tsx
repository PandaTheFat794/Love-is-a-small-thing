"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Lock,
  MapPin,
  Plus,
  Send,
  Star,
  X,
} from "lucide-react";
import { VisitedPlacesMap } from "@/components/memories/visited-places-map";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

type MemoriesView = "locket" | "gallery" | "map";
type PlaceCategory = "all" | "food" | "cafe" | "outing";

interface MemoryComment {
  id: string;
  author: string;
  text: string;
}

interface MemoryItem {
  id: string;
  authorName: string;
  authorAvatar: string;
  date: string;
  title: string;
  content: string;
  location: string;
  image: string;
  isPrivate: boolean;
  reactions: Record<string, number>;
  comments: MemoryComment[];
}

interface VisitedPlace {
  id: string;
  name: string;
  category: Exclude<PlaceCategory, "all">;
  address: string;
  lat: number;
  lng: number;
  photo: string;
  visitedDate: string;
  rating: number;
  note: string;
  mapsQuery: string;
}

const REACTION_EMOJIS = ["❤️", "🥰", "🔥", "🥺", "😂"] as const;

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "m1",
    authorName: "Minh Anh",
    authorAvatar: "/images/demo/avatar-partner.jpg",
    date: "24/11",
    title: "Hoàng hôn hôm mưa vừa tạnh",
    content:
      "Chạy vội ra ven hồ ngay lúc trời hửng nắng, ngồi nói chuyện tới khi lên đèn.",
    location: "Hồ Tây",
    image: "/images/demo/hero-sunset.jpg",
    isPrivate: false,
    reactions: { "❤️": 2, "🥰": 1 },
    comments: [
      {
        id: "cm1",
        author: "Minh Anh",
        text: "Hôm đó ảnh chụp vội mà màu trời đẹp quá trời.",
      },
    ],
  },
  {
    id: "m2",
    authorName: "Bạn",
    authorAvatar: "/images/demo/avatar-mine.jpg",
    date: "15/11",
    title: "Buổi sáng trốn việc đi uống cà phê",
    content:
      "Quán nhỏ trong ngõ vắng. Nhớ mãi lúc gọi đúng ly ô long ít đá không cần hỏi lại.",
    location: "Phan Đình Phùng",
    image: "/images/demo/coffee-date.jpg",
    isPrivate: false,
    reactions: { "❤️": 1, "🔥": 1 },
    comments: [],
  },
  {
    id: "m3",
    authorName: "Bạn",
    authorAvatar: "/images/demo/avatar-mine.jpg",
    date: "08/11",
    title: "Ghi chép riêng tối mưa lớn",
    content:
      "Biết ơn vì có một người luôn chịu lắng nghe những chuyện nhỏ nhặt cuối ngày.",
    location: "Ở nhà",
    image: "/images/demo/rainy-evening.jpg",
    isPrivate: true,
    reactions: {},
    comments: [],
  },
];

const INITIAL_PLACES: VisitedPlace[] = [
  {
    id: "vp1",
    name: "Tiệm mì lạnh phố Trúc Bạch",
    category: "food",
    address: "Phố Trúc Bạch, Ba Đình, Hà Nội",
    lat: 21.0445,
    lng: 105.8415,
    photo: "/images/demo/rainy-evening.jpg",
    visitedDate: "24/11",
    rating: 5,
    note: "Mì ngon, dễ dặn bỏ hành lá và không cay.",
    mapsQuery: "Phố Trúc Bạch, Ba Đình, Hà Nội",
  },
  {
    id: "vp2",
    name: "Quán trà ngõ Phan Đình Phùng",
    category: "cafe",
    address: "Phan Đình Phùng, Ba Đình, Hà Nội",
    lat: 21.0402,
    lng: 105.8434,
    photo: "/images/demo/coffee-date.jpg",
    visitedDate: "15/11",
    rating: 5,
    note: "Ô long nhài sữa 30% đường chuẩn gu, nhiều nắng sáng.",
    mapsQuery: "Phan Đình Phùng, Ba Đình, Hà Nội",
  },
  {
    id: "vp3",
    name: "Đường Thanh Niên – Hồ Tây",
    category: "outing",
    address: "Đường Thanh Niên, Tây Hồ, Hà Nội",
    lat: 21.0485,
    lng: 105.8371,
    photo: "/images/demo/hero-sunset.jpg",
    visitedDate: "24/11",
    rating: 5,
    note: "Đi bộ đón hoàng hôn cực hợp chụp ảnh film.",
    mapsQuery: "Đường Thanh Niên, Tây Hồ, Hà Nội",
  },
  {
    id: "vp4",
    name: "Triển lãm tranh phố Hàng Bài",
    category: "outing",
    address: "Hàng Bài, Hoàn Kiếm, Hà Nội",
    lat: 21.0232,
    lng: 105.8535,
    photo: "/images/demo/rainy-evening.jpg",
    visitedDate: "22/11",
    rating: 4,
    note: "Không gian yên tĩnh, trú mưa cuối tuần rất ổn.",
    mapsQuery: "Phố Hàng Bài, Hoàn Kiếm, Hà Nội",
  },
  {
    id: "vp5",
    name: "Bánh flan caramel Hàng Than",
    category: "food",
    address: "Phố Hàng Than, Ba Đình, Hà Nội",
    lat: 21.0422,
    lng: 105.8477,
    photo: "/images/demo/coffee-date.jpg",
    visitedDate: "09/11",
    rating: 5,
    note: "Món tráng miệng tủ sau mỗi buổi dạo phố.",
    mapsQuery: "Phố Hàng Than, Ba Đình, Hà Nội",
  },
];

const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  all: "Tất cả",
  food: "Quán ăn",
  cafe: "Cà phê",
  outing: "Chỗ chơi",
};

export function MemoriesPreview() {
  const [view, setView] = useState<MemoriesView>("locket");
  const [memories, setMemories] = useState<MemoryItem[]>(INITIAL_MEMORIES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [myReacts, setMyReacts] = useState<Record<string, string | null>>({
    m1: "❤️",
  });
  const [commentDraft, setCommentDraft] = useState("");

  // Visited Places + Photo-Pin Map state
  const [places, setPlaces] = useState<VisitedPlace[]>(INITIAL_PLACES);
  const [placeFilter, setPlaceFilter] = useState<PlaceCategory>("all");
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(
    INITIAL_PLACES[0].id
  );
  const [lightboxPlaceId, setLightboxPlaceId] = useState<string | null>(null);
  const [showAddPlace, setShowAddPlace] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newPlaceCategory, setNewPlaceCategory] =
    useState<Exclude<PlaceCategory, "all">>("cafe");
  const [newPlaceAddress, setNewPlaceAddress] = useState("");
  const [newPlaceNote, setNewPlaceNote] = useState("");
  const [newPlacePhoto, setNewPlacePhoto] = useState<string>(
    "/images/demo/coffee-date.jpg"
  );

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeMemory = memories[currentIndex] ?? memories[0];

  const goPrev = () =>
    setCurrentIndex((i) => (i > 0 ? i - 1 : memories.length - 1));
  const goNext = () =>
    setCurrentIndex((i) => (i < memories.length - 1 ? i + 1 : 0));

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    } else if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) goNext();
      else goPrev();
    }
  };

  const handleReact = (emoji: string) => {
    const memId = activeMemory.id;
    const prevEmoji = myReacts[memId] ?? null;
    const nextEmoji = prevEmoji === emoji ? null : emoji;

    setMyReacts((prev) => ({ ...prev, [memId]: nextEmoji }));
    setMemories((prev) =>
      prev.map((m) => {
        if (m.id !== memId) return m;
        const updated = { ...m.reactions };
        if (prevEmoji && updated[prevEmoji]) {
          updated[prevEmoji] = Math.max(0, updated[prevEmoji] - 1);
        }
        if (nextEmoji) {
          updated[nextEmoji] = (updated[nextEmoji] ?? 0) + 1;
        }
        return { ...m, reactions: updated };
      })
    );
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentDraft.trim();
    if (!trimmed || activeMemory.isPrivate) return;

    setMemories((prev) =>
      prev.map((m) =>
        m.id === activeMemory.id
          ? {
              ...m,
              comments: [
                ...m.comments,
                { id: `c-${Date.now()}`, author: "Bạn", text: trimmed },
              ],
            }
          : m
      )
    );
    setCommentDraft("");
  };

  const filteredPlaces =
    placeFilter === "all"
      ? places
      : places.filter((p) => p.category === placeFilter);

  const selectedPlace =
    places.find((p) => p.id === selectedPlaceId) ??
    filteredPlaces[0] ??
    places[0];

  const lightboxPlace = lightboxPlaceId
    ? places.find((p) => p.id === lightboxPlaceId) ?? null
    : null;

  const handlePlacePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.82);
      setNewPlacePhoto(dataUrl);
    } catch {
      // Ignore invalid image
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveNewPlace = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlaceName.trim();
    const address = newPlaceAddress.trim() || `${name}, Hà Nội`;
    if (!name) return;

    const jitterLat = 21.033 + ((places.length * 7) % 15) * 0.0012;
    const jitterLng = 105.842 + ((places.length * 11) % 15) * 0.0011;

    const created: VisitedPlace = {
      id: `vp-${Date.now()}`,
      name,
      category: newPlaceCategory,
      address,
      lat: jitterLat,
      lng: jitterLng,
      photo: newPlacePhoto,
      visitedDate: "Hôm nay",
      rating: 5,
      note: newPlaceNote.trim() || "Địa điểm mới lưu của hai đứa.",
      mapsQuery: `${name}, ${address}`,
    };

    setPlaces((prev) => [created, ...prev]);
    setPlaceFilter("all");
    setSelectedPlaceId(created.id);
    setLightboxPlaceId(created.id);
    setNewPlaceName("");
    setNewPlaceAddress("");
    setNewPlaceNote("");
    setShowAddPlace(false);
  };

  return (
    <div className="space-y-5">
      <header className="flex items-baseline justify-between">
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("memories.title")}
        </h1>
        {view === "locket" && (
          <span className="tabular-nums text-xs font-medium text-ink-muted">
            {currentIndex + 1} / {memories.length}
          </span>
        )}
      </header>

      {/* Clean 3-tab underline bar */}
      <div
        role="tablist"
        aria-label="Chế độ xem kỷ niệm"
        className="grid grid-cols-3 border-b border-paper-border"
      >
        {(
          [
            { id: "locket", label: t("memories.timelineTab") },
            { id: "gallery", label: t("memories.galleryTab") },
            { id: "map", label: t("memories.mapTab") },
          ] as const
        ).map((tab) => {
          const selected = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setView(tab.id)}
              className={`-mb-px border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                selected
                  ? "border-accent text-ink-primary"
                  : "border-transparent text-ink-muted hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOCKET-STYLE SWIPE FEED */}
      {view === "locket" && activeMemory && (
        <div className="space-y-4">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative aspect-square overflow-hidden rounded-[32px] bg-ink-primary shadow-[0_18px_40px_-24px_rgba(22,17,19,0.55)]"
          >
            <Image
              src={activeMemory.image}
              alt={activeMemory.title}
              fill
              sizes="(max-width: 448px) 100vw, 408px"
              className="object-cover"
            />
            <div className="photo-scrim absolute inset-0" />

            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-full bg-black/38 py-1 pl-1 pr-3 text-white backdrop-blur-md">
                <span className="relative h-6 w-6 overflow-hidden rounded-full border border-white/40">
                  <Image
                    src={activeMemory.authorAvatar}
                    alt={activeMemory.authorName}
                    fill
                    sizes="24px"
                    className="object-cover"
                  />
                </span>
                <span className="text-[11px] font-medium">
                  {activeMemory.authorName} · {activeMemory.date}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-black/38 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                {activeMemory.isPrivate ? (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>{t("memories.privateBadge")}</span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-3 w-3" />
                    <span>{activeMemory.location}</span>
                  </>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={goPrev}
              aria-label="Khoảnh khắc trước"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md transition-colors hover:bg-black/50"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Khoảnh khắc tiếp theo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md transition-colors hover:bg-black/50"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/42 px-4 py-3 text-white backdrop-blur-md">
              <h2 className="font-serif text-[17px] font-semibold leading-snug">
                {activeMemory.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-white/88">
                {activeMemory.content}
              </p>
            </div>
          </div>

          <div className="flex justify-center gap-1.5">
            {memories.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                aria-label={`Xem khoảnh khắc ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentIndex
                    ? "w-5 bg-accent"
                    : "w-1.5 bg-paper-border-strong"
                }`}
              />
            ))}
          </div>

          {!activeMemory.isPrivate ? (
            <div className="space-y-3.5 pt-1">
              <div className="flex items-center gap-1.5">
                {REACTION_EMOJIS.map((emoji) => {
                  const count = activeMemory.reactions[emoji] ?? 0;
                  const isActive = myReacts[activeMemory.id] === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleReact(emoji)}
                      aria-label={`Thả cảm xúc ${emoji}`}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs transition-all ${
                        isActive
                          ? "border-accent bg-accent-soft text-accent-ink"
                          : "border-paper-border bg-white text-ink-secondary hover:border-paper-border-strong"
                      }`}
                    >
                      <span className="text-sm leading-none">{emoji}</span>
                      {count > 0 && (
                        <span className="tabular-nums text-[11px] font-semibold">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeMemory.comments.length > 0 && (
                <ul className="space-y-1.5 border-t border-paper-border pt-3">
                  {activeMemory.comments.map((cm) => (
                    <li
                      key={cm.id}
                      className="text-xs leading-relaxed text-ink-secondary"
                    >
                      <span className="font-semibold text-ink-primary">
                        {cm.author}:{" "}
                      </span>
                      <span>{cm.text}</span>
                    </li>
                  ))}
                </ul>
              )}

              <form
                onSubmit={handleAddComment}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Viết bình luận..."
                  className="flex-1 rounded-full border border-paper-border-strong bg-white px-4 py-2 text-xs text-ink-primary placeholder:text-ink-muted"
                />
                <button
                  type="submit"
                  aria-label="Gửi bình luận"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
                  disabled={!commentDraft.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <p className="text-center text-xs text-ink-muted">
              Khoảnh khắc riêng tư — chỉ mình bạn thấy.
            </p>
          )}
        </div>
      )}

      {/* TAB 2: PHOTO GRID GALLERY */}
      {view === "gallery" && (
        <section className="grid grid-cols-2 gap-3">
          {memories.map((memory, idx) => (
            <button
              key={memory.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                setView("locket");
              }}
              className="space-y-1.5 text-left"
            >
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-paper-soft">
                <Image
                  src={memory.image}
                  alt={memory.title}
                  fill
                  sizes="(max-width: 448px) 50vw, 198px"
                  className="object-cover transition-transform hover:scale-105"
                />
              </div>
              <p className="truncate font-serif text-xs font-semibold text-ink-primary">
                {memory.title}
              </p>
              <p className="tabular-nums text-[11px] text-ink-muted">
                {memory.date}
              </p>
            </button>
          ))}
        </section>
      )}

      {/* TAB 3: INTERACTIVE PHOTO-PIN MAP OF VISITED PLACES */}
      {view === "map" && selectedPlace && (
        <div className="space-y-4">
          <div className="relative">
            <VisitedPlacesMap
              places={filteredPlaces}
              selectedPlaceId={selectedPlace.id}
              onSelectPlace={(id) => setSelectedPlaceId(id)}
              onOpenPhoto={(id) => setLightboxPlaceId(id)}
            />

            {/* Photo Viewer Sheet opened when tapping a photo pin */}
            {lightboxPlace && (
              <div
                role="dialog"
                aria-label={`Ảnh tại ${lightboxPlace.name}`}
                className="paper-card mt-3 overflow-hidden rounded-[24px]"
              >
                <div className="relative aspect-[16/10] w-full bg-paper-soft">
                  <Image
                    src={lightboxPlace.photo}
                    alt={lightboxPlace.name}
                    fill
                    sizes="(max-width: 448px) 100vw, 408px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxPlaceId(null)}
                    aria-label="Đóng xem ảnh"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-serif text-[17px] font-semibold text-ink-primary">
                        {lightboxPlace.name}
                      </h2>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-ochre">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {lightboxPlace.rating}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {lightboxPlace.address} · {lightboxPlace.visitedDate}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {lightboxPlace.note}
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      lightboxPlace.mapsQuery
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                  >
                    <span>Chỉ đường</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Filter & Add Spot Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(["all", "food", "cafe", "outing"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlaceFilter(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    placeFilter === cat
                      ? "bg-ink-primary text-white"
                      : "bg-white text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddPlace((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Lưu chỗ</span>
            </button>
          </div>

          {/* Inline Add Visited Place + Photo Form */}
          {showAddPlace && (
            <form
              onSubmit={handleSaveNewPlace}
              className="paper-card space-y-3 rounded-[22px] p-4"
            >
              <p className="font-serif text-sm font-semibold text-ink-primary">
                Thêm quán / chỗ đã chụp ảnh
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newPlaceName}
                  onChange={(e) => setNewPlaceName(e.target.value)}
                  placeholder="Tên quán hoặc chỗ chơi"
                  className="col-span-2 rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
                />
                <select
                  aria-label="Loại địa điểm"
                  value={newPlaceCategory}
                  onChange={(e) =>
                    setNewPlaceCategory(
                      e.target.value as Exclude<PlaceCategory, "all">
                    )
                  }
                  className="rounded-xl border border-paper-border-strong bg-paper-bg px-2 py-2 text-xs text-ink-primary"
                >
                  <option value="food">Quán ăn</option>
                  <option value="cafe">Cà phê</option>
                  <option value="outing">Chỗ chơi</option>
                </select>
              </div>
              <input
                type="text"
                value={newPlaceAddress}
                onChange={(e) => setNewPlaceAddress(e.target.value)}
                placeholder="Địa chỉ hoặc khu vực (vd: Hồ Tây, Hà Nội)"
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
              />
              <input
                type="text"
                value={newPlaceNote}
                onChange={(e) => setNewPlaceNote(e.target.value)}
                placeholder="Cảm nhận nhỏ về chỗ này..."
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-paper-border-strong bg-paper-bg px-3 py-1.5 text-xs font-medium text-ink-primary">
                <Camera className="h-3.5 w-3.5 text-accent" />
                <span>Chọn ảnh chụp tại đây</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePlacePhotoUpload}
                  className="hidden"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlace(false)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                >
                  Lưu địa điểm
                </button>
              </div>
            </form>
          )}

          {/* Visited Places List with Photo Thumbnails */}
          <div className="divide-y divide-paper-border border-y border-paper-border">
            {filteredPlaces.map((place) => {
              const isSelected = place.id === selectedPlace.id;
              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlaceId(place.id);
                    setLightboxPlaceId(place.id);
                  }}
                  className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors ${
                    isSelected ? "bg-accent-soft/60 px-2 -mx-2 rounded-xl" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-paper-border">
                      <Image
                        src={place.photo}
                        alt={place.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className="block truncate text-sm font-semibold text-ink-primary">
                        {place.name}
                      </span>
                      <p className="truncate text-xs text-ink-secondary">
                        {place.note}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-ink-muted">
                    {CATEGORY_LABELS[place.category]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
