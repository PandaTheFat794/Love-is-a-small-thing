import { z } from "zod";
import { MAX_SINGLE_IMAGE_DATA_URL } from "@/lib/domain/media";

export const VISITED_PLACE_CATEGORIES = ["food", "cafe", "outing"] as const;
export type VisitedPlaceCategory = (typeof VISITED_PLACE_CATEGORIES)[number];

export const MAX_MEMORY_IMAGES = 4;
export const MAX_IMAGE_DATA_URL_LEN = MAX_SINGLE_IMAGE_DATA_URL;
export const MAX_MEMORY_TOTAL_IMAGES_LEN = 720_000;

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
  images: string[];
  image?: string;
  isPrivate: boolean;
  reactionsByUser: Record<string, string>;
  comments: MemoryCommentItem[];
  createdAtMs: number;
}

export interface MemoryInput {
  title: string;
  content: string;
  location: string;
  images: string[];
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
  images: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Ảnh kỷ niệm không hợp lệ.")
        .max(
          MAX_IMAGE_DATA_URL_LEN,
          "Mỗi ảnh không được vượt quá dung lượng cho phép."
        )
    )
    .min(1, "Vui lòng chọn ít nhất 1 ảnh kỷ niệm.")
    .max(MAX_MEMORY_IMAGES, "Mỗi bài chỉ đăng tối đa 4 ảnh.")
    .refine(
      (list) =>
        list.reduce((sum, item) => sum + item.length, 0) <=
        MAX_MEMORY_TOTAL_IMAGES_LEN,
      {
        message:
          "Tổng dung lượng các ảnh vượt mức cho phép (720 KB). Hãy chọn ảnh nhẹ hơn hoặc giảm bớt ảnh.",
      }
    ),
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
    .max(MAX_IMAGE_DATA_URL_LEN, "Ảnh địa điểm quá lớn, vui lòng chọn ảnh nhỏ hơn."),
  rating: z.number().int().min(1).max(5),
  note: z.string().trim().max(400),
  mapsQuery: z.string().trim().max(260),
});

export function normalizeMemoryImages(raw: {
  images?: unknown;
  image?: unknown;
}): string[] {
  if (Array.isArray(raw.images)) {
    const valid = raw.images
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_MEMORY_IMAGES);
    if (valid.length > 0) return valid;
  }
  if (typeof raw.image === "string" && raw.image.trim().length > 0) {
    return [raw.image.trim()];
  }
  return [];
}

export function filterVisibleMemories(
  memories: FirestoreMemory[],
  viewerUid: string
): FirestoreMemory[] {
  return memories.filter((m) => !m.isPrivate || m.authorId === viewerUid);
}

export function canInteractWithMemory(
  memory: Pick<FirestoreMemory, "isPrivate">
): boolean {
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
