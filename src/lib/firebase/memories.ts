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
  where,
} from "firebase/firestore";
import {
  MAX_IMAGE_DATA_URL_LEN,
  MAX_MEMORY_IMAGES,
  MAX_MEMORY_TOTAL_IMAGES_LEN,
  VISITED_PLACE_CATEGORIES,
  aggregateReactions,
  canInteractWithMemory,
  filterVisibleMemories,
  memoryInputSchema,
  normalizeMemoryImages,
  visitedPlaceInputSchema,
  type FirestoreMemory,
  type FirestoreVisitedPlace,
  type MemoryCommentItem,
  type MemoryInput,
  type VisitedPlaceCategory,
  type VisitedPlaceInput,
} from "@/lib/domain/memories";
import { getFirebaseDb } from "@/lib/firebase/client";

export {
  MAX_IMAGE_DATA_URL_LEN,
  MAX_MEMORY_IMAGES,
  MAX_MEMORY_TOTAL_IMAGES_LEN,
  VISITED_PLACE_CATEGORIES,
  aggregateReactions,
  canInteractWithMemory,
  filterVisibleMemories,
  memoryInputSchema,
  normalizeMemoryImages,
  visitedPlaceInputSchema,
};
export type {
  FirestoreMemory,
  FirestoreVisitedPlace,
  MemoryCommentItem,
  MemoryInput,
  VisitedPlaceCategory,
  VisitedPlaceInput,
};

function formatShortDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

function mapDocToMemory(id: string, raw: Record<string, unknown>): FirestoreMemory {
  const images = normalizeMemoryImages(raw);
  return {
    id,
    authorId: typeof raw.authorId === "string" ? raw.authorId : "",
    authorName: typeof raw.authorName === "string" ? raw.authorName : "Bạn",
    authorAvatar: typeof raw.authorAvatar === "string" ? raw.authorAvatar : "",
    date: typeof raw.date === "string" ? raw.date : formatShortDate(new Date()),
    title: typeof raw.title === "string" ? raw.title : "",
    content: typeof raw.content === "string" ? raw.content : "",
    location: typeof raw.location === "string" ? raw.location : "",
    images,
    image: images[0] ?? "",
    isPrivate: Boolean(raw.isPrivate),
    reactionsByUser:
      (raw.reactionsByUser as Record<string, string> | undefined) ?? {},
    comments: Array.isArray(raw.comments)
      ? (raw.comments as MemoryCommentItem[])
      : [],
    createdAtMs: typeof raw.createdAtMs === "number" ? raw.createdAtMs : 0,
  };
}

export async function loadVisibleMemories(
  coupleId: string,
  viewerUid: string
): Promise<FirestoreMemory[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const colRef = collection(db, "couples", coupleId, "memories");
  const [sharedSnap, mineSnap] = await Promise.all([
    getDocs(query(colRef, where("isPrivate", "==", false))),
    getDocs(query(colRef, where("authorId", "==", viewerUid))),
  ]);

  const byId = new Map<string, FirestoreMemory>();
  for (const snap of [sharedSnap, mineSnap]) {
    for (const d of snap.docs) {
      byId.set(d.id, mapDocToMemory(d.id, d.data() as Record<string, unknown>));
    }
  }

  return (filterVisibleMemories(Array.from(byId.values()), viewerUid) as FirestoreMemory[]).sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );
}

export async function createMemory(
  coupleId: string,
  authorUid: string,
  authorName: string,
  authorAvatar: string,
  input: MemoryInput | (Omit<MemoryInput, "images"> & { image: string; images?: string[] })
): Promise<FirestoreMemory> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const images = normalizeMemoryImages(input);
  const validated = memoryInputSchema.parse({
    title: input.title,
    content: input.content,
    location: input.location,
    images,
    isPrivate: input.isPrivate,
  });

  const now = new Date();
  const dateLabel = formatShortDate(now);
  const createdAtMs = now.getTime();

  const payload = {
    authorId: authorUid,
    authorName: authorName.trim() || "Bạn",
    authorAvatar: authorAvatar || "",
    date: dateLabel,
    title: validated.title,
    content: validated.content,
    location: validated.location || "",
    images: validated.images,
    image: validated.images[0] ?? "",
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
      photo: data.photo ?? "",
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const validated = visitedPlaceInputSchema.parse(input);
  const now = new Date();
  const createdAtMs = now.getTime();
  const visitedDate = formatShortDate(now);

  const payload = {
    createdBy: creatorUid,
    name: validated.name,
    category: validated.category,
    address: validated.address || validated.name,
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
