import {
  addDoc,
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseDb } from "@/lib/firebase/client";

export const VISITED_PLACE_CATEGORIES = ["food", "cafe", "outing"] as const;
export type VisitedPlaceCategory = (typeof VISITED_PLACE_CATEGORIES)[number];

export interface MemoryCommentItem {
  id: string;
  authorId: string;
  author: string;
  text: string;
  createdAtMs: number;
}

export interface FirestoreMemory {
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
  reactionsByUser: Record<string, string>;
  comments: MemoryCommentItem[];
  createdAtMs: number;
}

export interface MemoryInput {
  title: string;
  content: string;
  location: string;
  image: string;
  isPrivate: boolean;
}

export interface FirestoreVisitedPlace {
  id: string;
  createdBy: string;
  name: string;
  category: VisitedPlaceCategory;
  address: string;
  lat: number;
  lng: number;
  photo: string;
  visitedDate: string;
  rating: number;
  note: string;
  mapsQuery: string;
  createdAtMs: number;
}

export interface VisitedPlaceInput {
  name: string;
  category: VisitedPlaceCategory;
  address: string;
  lat: number;
  lng: number;
  photo: string;
  rating: number;
  note: string;
  mapsQuery: string;
}

export const memoryInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề kỷ niệm.").max(120),
  content: z.string().trim().max(1000),
  location: z.string().trim().max(120),
  image: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn ảnh kỷ niệm.")
    .max(260_000, "Ảnh quá lớn, vui lòng chọn ảnh nhỏ hơn."),
  isPrivate: z.boolean(),
});

export const visitedPlaceInputSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên địa điểm.").max(120),
  category: z.enum(VISITED_PLACE_CATEGORIES),
  address: z.string().trim().max(240),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  photo: z
    .string()
    .trim()
    .min(1)
    .max(260_000, "Ảnh địa điểm quá lớn, vui lòng chọn ảnh nhỏ hơn."),
  rating: z.number().int().min(1).max(5),
  note: z.string().trim().max(400),
  mapsQuery: z.string().trim().max(260),
});

export function filterVisibleMemories(
  memories: FirestoreMemory[],
  viewerUid: string
): FirestoreMemory[] {
  return memories.filter((m) => !m.isPrivate || m.authorId === viewerUid);
}

export function canInteractWithMemory(memory: Pick<FirestoreMemory, "isPrivate">): boolean {
  return !memory.isPrivate;
}

export function aggregateReactions(
  reactionsByUser: Record<string, string>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const emoji of Object.values(reactionsByUser)) {
    if (!emoji) continue;
    counts[emoji] = (counts[emoji] ?? 0) + 1;
  }
  return counts;
}

function formatShortDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

export async function loadVisibleMemories(
  coupleId: string,
  viewerUid: string
): Promise<FirestoreMemory[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "memories"),
      orderBy("createdAtMs", "desc")
    )
  );

  const items: FirestoreMemory[] = snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreMemory>;
    return {
      id: d.id,
      authorId: data.authorId ?? "",
      authorName: data.authorName ?? "Bạn",
      authorAvatar: data.authorAvatar ?? "/images/demo/avatar-mine.jpg",
      date: data.date ?? formatShortDate(new Date()),
      title: data.title ?? "",
      content: data.content ?? "",
      location: data.location ?? "",
      image: data.image ?? "/images/demo/hero-sunset.jpg",
      isPrivate: Boolean(data.isPrivate),
      reactionsByUser: data.reactionsByUser ?? {},
      comments: Array.isArray(data.comments) ? data.comments : [],
      createdAtMs: data.createdAtMs ?? 0,
    };
  });

  return filterVisibleMemories(items, viewerUid);
}

export async function createMemory(
  coupleId: string,
  authorUid: string,
  authorName: string,
  authorAvatar: string,
  input: MemoryInput
): Promise<FirestoreMemory> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = memoryInputSchema.parse(input);
  const now = new Date();
  const dateLabel = formatShortDate(now);
  const createdAtMs = now.getTime();

  const payload = {
    authorId: authorUid,
    authorName: authorName.trim() || "Bạn",
    authorAvatar: authorAvatar || "/images/demo/avatar-mine.jpg",
    date: dateLabel,
    title: validated.title,
    content: validated.content,
    location: validated.location || "Hà Nội",
    image: validated.image,
    isPrivate: validated.isPrivate,
    reactionsByUser: {} as Record<string, string>,
    comments: [] as MemoryCommentItem[],
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "memories"),
    payload
  );

  return {
    id: ref.id,
    ...payload,
  };
}

export async function toggleMemoryReaction(
  coupleId: string,
  memoryId: string,
  userUid: string,
  emoji: string | null
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await updateDoc(doc(db, "couples", coupleId, "memories", memoryId), {
    [`reactionsByUser.${userUid}`]: emoji === null ? deleteField() : emoji,
  });
}

export async function addMemoryComment(
  coupleId: string,
  memoryId: string,
  authorUid: string,
  authorName: string,
  text: string
): Promise<MemoryCommentItem> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Vui lòng nhập nội dung bình luận.");
  }

  const comment: MemoryCommentItem = {
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorId: authorUid,
    author: authorName.trim() || "Bạn",
    text: trimmed.slice(0, 400),
    createdAtMs: Date.now(),
  };

  await updateDoc(doc(db, "couples", coupleId, "memories", memoryId), {
    comments: arrayUnion(comment),
  });

  return comment;
}

export async function loadVisitedPlaces(
  coupleId: string
): Promise<FirestoreVisitedPlace[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "visited_places"),
      orderBy("createdAtMs", "desc")
    )
  );

  return snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreVisitedPlace>;
    return {
      id: d.id,
      createdBy: data.createdBy ?? "",
      name: data.name ?? "",
      category: VISITED_PLACE_CATEGORIES.includes(
        data.category as VisitedPlaceCategory
      )
        ? (data.category as VisitedPlaceCategory)
        : "cafe",
      address: data.address ?? "",
      lat: typeof data.lat === "number" ? data.lat : 21.035,
      lng: typeof data.lng === "number" ? data.lng : 105.845,
      photo: data.photo ?? "/images/demo/coffee-date.jpg",
      visitedDate: data.visitedDate ?? "Hôm nay",
      rating: typeof data.rating === "number" ? data.rating : 5,
      note: data.note ?? "",
      mapsQuery: data.mapsQuery ?? data.address ?? data.name ?? "",
      createdAtMs: data.createdAtMs ?? 0,
    };
  });
}

export async function createVisitedPlace(
  coupleId: string,
  creatorUid: string,
  input: VisitedPlaceInput
): Promise<FirestoreVisitedPlace> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = visitedPlaceInputSchema.parse(input);
  const now = new Date();
  const createdAtMs = now.getTime();
  const visitedDate = formatShortDate(now);

  const payload = {
    createdBy: creatorUid,
    name: validated.name,
    category: validated.category,
    address: validated.address || `${validated.name}, Hà Nội`,
    lat: validated.lat,
    lng: validated.lng,
    photo: validated.photo,
    visitedDate,
    rating: validated.rating,
    note: validated.note || "Địa điểm mới lưu của hai đứa.",
    mapsQuery: validated.mapsQuery || `${validated.name}, ${validated.address}`,
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "visited_places"),
    payload
  );

  return {
    id: ref.id,
    ...payload,
  };
}
