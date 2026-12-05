"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Images,
  Lock,
  MapPin,
  Plus,
  Send,
  Star,
  X,
} from "lucide-react";
import { VisitedPlacesMap } from "@/components/memories/visited-places-map";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  addMemoryComment,
  aggregateReactions,
  createMemory,
  createVisitedPlace,
  loadVisitedPlaces,
  loadVisibleMemories,
  toggleMemoryReaction,
  type MemoryCommentItem,
} from "@/lib/firebase/memories";
import { getUserSpace } from "@/lib/firebase/pairing";
import { recordCloudStreakActivity } from "@/lib/firebase/space-sync";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";
import { recordMyStreakActivity } from "@/lib/streak/daily-streak";

type MemoriesView = "locket" | "journal" | "gallery" | "map";
type JournalPrivacyFilter = "all" | "shared" | "private";
type PlaceCategory = "all" | "food" | "cafe" | "outing";

interface MemoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  date: string;
  title: string;
  content: string;
  location: string;
  image: string;
  isPrivate: boolean;
  reactions: Record<string, number>;
  reactionsByUser: Record<string, string>;
  comments: Pick<MemoryCommentItem, "id" | "author" | "text">[];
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

const DEFAULT_MEMORY_IMAGE = "/images/demo/hero-sunset.jpg";
const REACTION_EMOJIS = ["❤️", "🥰", "🔥", "🥺", "😂"] as const;

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "m1",
    authorId: "preview-partner",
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
    reactionsByUser: {},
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
    authorId: "preview-me",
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
    reactionsByUser: {},
    comments: [],
  },
  {
    id: "m3",
    authorId: "preview-me",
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
    reactionsByUser: {},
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
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);

  const [view, setView] = useState<MemoriesView>("locket");
  const [journalFilter, setJournalFilter] = useState<JournalPrivacyFilter>("all");
  const [memories, setMemories] = useState<MemoryItem[]>(INITIAL_MEMORIES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [myReacts, setMyReacts] = useState<Record<string, string | null>>({
    m1: "❤️",
  });
  const [commentDraft, setCommentDraft] = useState("");

  // New Locket memory composer state
  const [showNewMemory, setShowNewMemory] = useState(false);
  const [newMemTitle, setNewMemTitle] = useState("");
  const [newMemContent, setNewMemContent] = useState("");
  const [newMemLocation, setNewMemLocation] = useState("");
  const [newMemImage, setNewMemImage] = useState(DEFAULT_MEMORY_IMAGE);
  const [hasPickedMemPhoto, setHasPickedMemPhoto] = useState(false);
  const [newMemPrivate, setNewMemPrivate] = useState(false);
  const [memoryFormError, setMemoryFormError] = useState<string | null>(null);
  const [savingMemory, setSavingMemory] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackCaptureRef = useRef<HTMLInputElement | null>(null);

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
  const [placeFormError, setPlaceFormError] = useState<string | null>(null);
  const [savingPlace, setSavingPlace] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const isLiveCloud = Boolean(authUid && coupleId);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);

      try {
        const [cloudMemories, cloudPlaces] = await Promise.all([
          loadVisibleMemories(space.coupleId, user.uid),
          loadVisitedPlaces(space.coupleId),
        ]);

        const mappedMemories: MemoryItem[] = cloudMemories.map((m) => ({
          id: m.id,
          authorId: m.authorId,
          authorName: m.authorId === user.uid ? "Bạn" : m.authorName,
          authorAvatar: m.authorAvatar,
          date: m.date,
          title: m.title,
          content: m.content,
          location: m.location,
          image: m.image,
          isPrivate: m.isPrivate,
          reactions: aggregateReactions(m.reactionsByUser),
          reactionsByUser: m.reactionsByUser,
          comments: m.comments,
        }));

        const initialReactMap: Record<string, string | null> = {};
        for (const m of cloudMemories) {
          initialReactMap[m.id] = m.reactionsByUser[user.uid] ?? null;
        }

        setMemories(mappedMemories);
        setMyReacts(initialReactMap);
        setCurrentIndex(0);

        setPlaces(cloudPlaces);
        if (cloudPlaces[0]) {
          setSelectedPlaceId(cloudPlaces[0].id);
        }
      } catch {
        // Keep current view on transient fetch failure
      }
    });

    return () => unsub();
  }, []);

  const activeMemory = memories[currentIndex] ?? memories[0];

  const goPrev = () =>
    setCurrentIndex((i) => (i > 0 ? i - 1 : Math.max(0, memories.length - 1)));
  const goNext = () =>
    setCurrentIndex((i) => (i < memories.length - 1 ? i + 1 : 0));

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || memories.length === 0) return;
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

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Trình duyệt chưa hỗ trợ camera trực tiếp, đang mở chọn ảnh từ máy."
      );
      fallbackCaptureRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setCameraError(
        "Chưa truy cập được camera trực tiếp. Hãy chọn hoặc chụp qua máy ảnh thiết bị."
      );
      fallbackCaptureRef.current?.click();
    }
  };

  const handleSnapPhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 720;
    const height = video.videoHeight || 540;
    const maxEdge = 720;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setNewMemImage(canvas.toDataURL("image/jpeg", 0.8));
      setHasPickedMemPhoto(true);
    }
    stopCameraStream();
  };

  const handleNewMemoryPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 720, 0.78);
      setNewMemImage(dataUrl);
      setHasPickedMemPhoto(true);
    } catch {
      // Ignore invalid image
    } finally {
      e.target.value = "";
    }
  };

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newMemTitle.trim();
    if (!title) {
      setMemoryFormError("Vui lòng nhập tiêu đề khoảnh khắc.");
      return;
    }
    setMemoryFormError(null);

    setSavingMemory(true);
    try {
      let created: MemoryItem;
      if (isLiveCloud && coupleId && authUid) {
        const saved = await createMemory(
          coupleId,
          authUid,
          authName,
          "/images/demo/avatar-mine.jpg",
          {
            title,
            content: newMemContent.trim(),
            location: newMemLocation.trim() || "Hà Nội",
            image: newMemImage,
            isPrivate: newMemPrivate,
          }
        );
        created = {
          id: saved.id,
          authorId: saved.authorId,
          authorName: "Bạn",
          authorAvatar: saved.authorAvatar,
          date: saved.date,
          title: saved.title,
          content: saved.content,
          location: saved.location,
          image: saved.image,
          isPrivate: saved.isPrivate,
          reactions: {},
          reactionsByUser: {},
          comments: [],
        };
      } else {
        const now = new Date();
        created = {
          id: `m-${now.getTime()}`,
          authorId: "preview-me",
          authorName: "Bạn",
          authorAvatar: "/images/demo/avatar-mine.jpg",
          date: `${String(now.getDate()).padStart(2, "0")}/${String(
            now.getMonth() + 1
          ).padStart(2, "0")}`,
          title,
          content: newMemContent.trim() || "Khoảnh khắc mới vừa lưu lại.",
          location: newMemLocation.trim() || "Hà Nội",
          image: newMemImage,
          isPrivate: newMemPrivate,
          reactions: {},
          reactionsByUser: {},
          comments: [],
        };
      }

      setMemories((prev) => [created, ...prev]);
      recordMyStreakActivity();
      if (isLiveCloud && coupleId && authUid) {
        void recordCloudStreakActivity(coupleId, authUid);
      }
      setCurrentIndex(0);
      setView("locket");
      setNewMemTitle("");
      setNewMemContent("");
      setNewMemLocation("");
      setNewMemImage(DEFAULT_MEMORY_IMAGE);
      setHasPickedMemPhoto(false);
      setNewMemPrivate(false);
      stopCameraStream();
      setShowNewMemory(false);
    } finally {
      setSavingMemory(false);
    }
  };

  const handleReact = async (emoji: string) => {
    if (!activeMemory || activeMemory.isPrivate) return;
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

    if (isLiveCloud && coupleId && authUid) {
      await toggleMemoryReaction(coupleId, memId, authUid, nextEmoji);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMemory || activeMemory.isPrivate) return;
    const trimmed = commentDraft.trim();
    if (!trimmed) return;

    setCommentDraft("");

    if (isLiveCloud && coupleId && authUid) {
      const comment = await addMemoryComment(
        coupleId,
        activeMemory.id,
        authUid,
        authName,
        trimmed
      );
      setMemories((prev) =>
        prev.map((m) =>
          m.id === activeMemory.id
            ? { ...m, comments: [...m.comments, comment] }
            : m
        )
      );
      return;
    }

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
  };

  const filteredPlaces =
    placeFilter === "all"
      ? places
      : places.filter((p) => p.category === placeFilter);

  const selectedPlace =
    places.find((p) => p.id === selectedPlaceId) ??
    filteredPlaces[0] ??
    places[0] ??
    null;

  const lightboxPlace = lightboxPlaceId
    ? places.find((p) => p.id === lightboxPlaceId) ?? null
    : null;

  const handlePlacePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 720, 0.78);
      setNewPlacePhoto(dataUrl);
    } catch {
      // Ignore invalid image
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveNewPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlaceName.trim();
    const address = newPlaceAddress.trim() || `${name}, Hà Nội`;
    if (!name) {
      setPlaceFormError("Vui lòng nhập tên quán hoặc địa điểm.");
      return;
    }
    setPlaceFormError(null);

    const jitterLat = 21.033 + ((places.length * 7) % 15) * 0.0012;
    const jitterLng = 105.842 + ((places.length * 11) % 15) * 0.0011;
    const note = newPlaceNote.trim() || "Địa điểm mới lưu của hai đứa.";
    const mapsQuery = `${name}, ${address}`;

    setSavingPlace(true);
    try {
      let created: VisitedPlace;
      if (isLiveCloud && coupleId && authUid) {
        const saved = await createVisitedPlace(coupleId, authUid, {
          name,
          category: newPlaceCategory,
          address,
          lat: jitterLat,
          lng: jitterLng,
          photo: newPlacePhoto,
          rating: 5,
          note,
          mapsQuery,
        });
        created = saved;
      } else {
        created = {
          id: `vp-${Date.now()}`,
          name,
          category: newPlaceCategory,
          address,
          lat: jitterLat,
          lng: jitterLng,
          photo: newPlacePhoto,
          visitedDate: "Hôm nay",
          rating: 5,
          note,
          mapsQuery,
        };
      }

      setPlaces((prev) => [created, ...prev]);
      setPlaceFilter("all");
      setSelectedPlaceId(created.id);
      setLightboxPlaceId(created.id);
      setNewPlaceName("");
      setNewPlaceAddress("");
      setNewPlaceNote("");
      setShowAddPlace(false);
    } finally {
      setSavingPlace(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
            {t("memories.title")}
          </h1>
          {view === "locket" && memories.length > 0 && (
            <span className="tabular-nums text-xs font-medium text-ink-muted">
              {currentIndex + 1} / {memories.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowNewMemory((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>Đăng ảnh</span>
        </button>
      </header>

      {/* Bottom Sheet Locket Memory Composer */}
      <BottomSheet
        open={showNewMemory}
        onClose={() => {
          stopCameraStream();
          setCameraError(null);
          setShowNewMemory(false);
          setMemoryFormError(null);
        }}
        title="Lưu khoảnh khắc mới"
      >
        <form
          noValidate
          onSubmit={handleCreateMemory}
          className="space-y-3 text-xs"
        >
          <input
            type="text"
            maxLength={120}
            value={newMemTitle}
            onChange={(e) => {
              setNewMemTitle(e.target.value);
              if (memoryFormError) setMemoryFormError(null);
            }}
            placeholder="Tiêu đề khoảnh khắc (vd: Cà phê chiều mưa)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />
          <textarea
            rows={2}
            maxLength={1000}
            value={newMemContent}
            onChange={(e) => setNewMemContent(e.target.value)}
            placeholder="Kể lại đôi dòng về lúc đó..."
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />
          <input
            type="text"
            maxLength={120}
            value={newMemLocation}
            onChange={(e) => setNewMemLocation(e.target.value)}
            placeholder="Địa điểm (vd: Hồ Tây)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-surface px-3 py-2 font-medium text-ink-primary hover:border-accent">
              <Images className="h-3.5 w-3.5 text-accent" />
              <span>Chọn ảnh</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleNewMemoryPhoto}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleOpenCamera()}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-surface px-3 py-2 font-medium text-ink-primary hover:border-accent"
            >
              <Camera className="h-3.5 w-3.5 text-accent" />
              <span>Chụp ảnh</span>
            </button>

            <input
              ref={fallbackCaptureRef}
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Chụp ảnh bằng camera máy"
              onChange={handleNewMemoryPhoto}
              className="hidden"
            />
          </div>

          {cameraOpen && (
            <div className="space-y-2 rounded-2xl border border-paper-border-strong bg-paper-bg p-2.5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={stopCameraStream}
                  className="rounded-full px-3 py-1.5 font-medium text-ink-secondary"
                >
                  Đóng camera
                </button>
                <button
                  type="button"
                  onClick={handleSnapPhoto}
                  className="rounded-full bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover"
                >
                  Chụp ngay
                </button>
              </div>
            </div>
          )}

          {cameraError && (
            <p className="text-[11px] text-ink-secondary">{cameraError}</p>
          )}

          {hasPickedMemPhoto && (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-paper-border bg-paper-soft">
              <Image
                src={newMemImage}
                alt="Ảnh khoảnh khắc đã chọn"
                fill
                sizes="360px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setNewMemImage(DEFAULT_MEMORY_IMAGE);
                  setHasPickedMemPhoto(false);
                }}
                aria-label="Xóa ảnh đã chọn"
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {memoryFormError && (
            <p role="alert" className="text-xs font-medium text-accent">
              {memoryFormError}
            </p>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              role="switch"
              aria-checked={newMemPrivate}
              onClick={() => setNewMemPrivate((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-surface px-3 py-1.5 font-medium text-ink-primary"
            >
              {newMemPrivate ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-accent" />
                  <span>Riêng tư</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-sage" />
                  <span>Chung 2 người</span>
                </>
              )}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setShowNewMemory(false);
                  setMemoryFormError(null);
                }}
                className="rounded-full px-3 py-1.5 font-medium text-ink-muted"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingMemory}
                className="rounded-full bg-accent px-4 py-1.5 font-semibold text-white disabled:opacity-60"
              >
                {savingMemory ? "Đang lưu..." : "Đăng kỷ niệm"}
              </button>
            </div>
          </div>
        </form>
      </BottomSheet>

      {/* Frosted Rose Segmented 4-Tab Switcher (Lướt ảnh · Nhật ký · Thư viện · Bản đồ) */}
      <div
        role="tablist"
        aria-label="Chế độ xem kỷ niệm"
        className="bento-tile grid grid-cols-4 gap-1 rounded-full p-1"
      >
        {(
          [
            { id: "locket", label: t("memories.timelineTab") },
            { id: "journal", label: t("memories.journalTab") },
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
              className={`rounded-full py-2 text-xs font-semibold transition-all ${
                selected
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB: NHẬT KÝ VIẾT TAY */}
      {view === "journal" && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "shared", label: "Chung 2 người" },
                  { id: "private", label: "Riêng tư" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setJournalFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    journalFilter === f.id
                      ? "bg-accent text-white"
                      : "bento-tile text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowNewMemory(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Viết nhật ký</span>
            </button>
          </div>

          <div className="space-y-3">
            {memories
              .filter((m) =>
                journalFilter === "all"
                  ? true
                  : journalFilter === "private"
                    ? m.isPrivate
                    : !m.isPrivate
              )
              .map((entry) => {
                const idx = memories.findIndex((m) => m.id === entry.id);
                return (
                  <article
                    key={entry.id}
                    className="bento-tile space-y-2.5 rounded-[22px] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="relative h-6 w-6 overflow-hidden rounded-full border border-paper-border">
                          <Image
                            src={entry.authorAvatar}
                            alt={entry.authorName}
                            fill
                            sizes="24px"
                            className="object-cover"
                          />
                        </span>
                        <span className="text-xs font-semibold text-ink-primary">
                          {entry.authorName}
                        </span>
                        <span className="tabular-nums text-[11px] text-ink-muted">
                          · {entry.date}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${
                          entry.isPrivate
                            ? "bg-accent-soft text-accent-ink"
                            : "bg-sage-soft text-sage"
                        }`}
                      >
                        {entry.isPrivate ? (
                          <>
                            <Lock className="h-3 w-3" />
                            <span>Riêng tư</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Chung 2 người</span>
                          </>
                        )}
                      </span>
                    </div>

                    <h2 className="font-serif text-[17px] font-semibold leading-snug text-ink-primary">
                      {entry.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {entry.content}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                        <MapPin className="h-3 w-3" />
                        <span>{entry.location}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (idx >= 0) setCurrentIndex(idx);
                          setView("locket");
                        }}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Xem khung ảnh
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {/* TAB 1: LOCKET-STYLE SWIPE FEED */}
      {view === "locket" && !activeMemory && (
        <div className="paper-card rounded-[26px] p-6 text-center space-y-3">
          <p className="font-serif text-lg font-semibold text-ink-primary">
            Chưa có khoảnh khắc nào
          </p>
          <p className="text-xs text-ink-secondary">
            Bấm &ldquo;Đăng ảnh&rdquo; ở góc trên để lưu bức ảnh kỷ niệm đầu
            tiên của hai bạn.
          </p>
        </div>
      )}

      {view === "locket" && activeMemory && (
        <div className="space-y-4">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-paper-border bg-blush-velvet shadow-[0_18px_40px_-24px_rgba(110,28,54,0.38)]"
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
              <div className="flex items-center gap-2 rounded-full bg-black/28 py-1 pl-1 pr-3 text-white backdrop-blur-md">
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

              <span className="inline-flex items-center gap-1 rounded-full bg-black/28 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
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
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/28 text-white backdrop-blur-md transition-colors hover:bg-black/48"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Khoảnh khắc tiếp theo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/28 text-white backdrop-blur-md transition-colors hover:bg-black/48"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute inset-x-5 bottom-5 text-white">
              <h2 className="font-serif text-[19px] font-semibold leading-snug">
                {activeMemory.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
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
                      onClick={() => void handleReact(emoji)}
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
                <ul className="space-y-2 border-t border-paper-border pt-3">
                  {activeMemory.comments.map((cm) => (
                    <li
                      key={cm.id}
                      className="rounded-2xl border border-paper-border bg-paper-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary"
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
                noValidate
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
              className="group space-y-1.5 text-left"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] border border-paper-border bg-blush-velvet">
                <Image
                  src={memory.image}
                  alt={memory.title}
                  fill
                  sizes="(max-width: 448px) 50vw, 198px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="tabular-nums absolute bottom-2.5 left-2.5 rounded-full bg-paper-surface/90 px-2.5 py-0.5 text-[10px] font-semibold text-ink-primary backdrop-blur-xs">
                  {memory.date}
                </span>
              </div>
              <p className="truncate font-display text-xs font-semibold text-ink-primary">
                {memory.title}
              </p>
            </button>
          ))}
        </section>
      )}

      {/* TAB 3: INTERACTIVE PHOTO-PIN MAP OF VISITED PLACES */}
      {view === "map" && (
        <div className="space-y-4">
          {selectedPlace && (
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
                  className="mt-3 overflow-hidden rounded-[24px] border border-paper-border bg-paper-surface"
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
          )}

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
              onClick={() => {
                setLightboxPlaceId(null);
                setPlaceFormError(null);
                setShowAddPlace(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Lưu chỗ</span>
            </button>
          </div>

          {/* Bottom Sheet Add Visited Place + Photo Form */}
          <BottomSheet
            open={showAddPlace}
            onClose={() => {
              setShowAddPlace(false);
              setPlaceFormError(null);
            }}
            title="Ghim địa điểm mới"
          >
            <form
              noValidate
              onSubmit={handleSaveNewPlace}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newPlaceName}
                  onChange={(e) => {
                    setNewPlaceName(e.target.value);
                    if (placeFormError) setPlaceFormError(null);
                  }}
                  placeholder="Tên quán hoặc chỗ chơi"
                  className="col-span-2 rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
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
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
              <input
                type="text"
                value={newPlaceNote}
                onChange={(e) => setNewPlaceNote(e.target.value)}
                placeholder="Cảm nhận nhỏ về chỗ này..."
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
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
              {placeFormError && (
                <p role="alert" className="text-xs font-medium text-accent">
                  {placeFormError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddPlace(false);
                    setPlaceFormError(null);
                  }}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingPlace}
                  className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {savingPlace ? "Đang lưu..." : "Lưu địa điểm"}
                </button>
              </div>
            </form>
          </BottomSheet>

          {/* Visited Places List with Photo Thumbnails */}
          {filteredPlaces.length === 0 ? (
            <p className="py-4 text-center text-xs text-ink-muted">
              Chưa có địa điểm nào được ghim ảnh. Bấm &ldquo;Lưu chỗ&rdquo; để
              thêm quán đầu tiên nhé.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredPlaces.map((place) => {
                const isSelected = selectedPlace
                  ? place.id === selectedPlace.id
                  : false;
                return (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlaceId(place.id);
                      setLightboxPlaceId(place.id);
                    }}
                    className={`bento-tile flex w-full items-center justify-between gap-3 rounded-[20px] p-3 text-left transition-all active:scale-[0.99] ${
                      isSelected
                        ? "border-accent bg-accent-soft/45 ring-1 ring-accent/25"
                        : "hover:border-paper-border-strong"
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
                    <span className="shrink-0 rounded-full bg-paper-soft px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                      {CATEGORY_LABELS[place.category]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
