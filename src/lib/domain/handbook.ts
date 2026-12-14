import { z } from "zod";
import { MAX_SINGLE_IMAGE_DATA_URL } from "@/lib/domain/media";

export const NOTE_CATEGORIES = [
  "gift_idea",
  "small_habit",
  "food_drink",
  "other",
] as const;

export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export const NOTE_CATEGORY_LABELS: Record<NoteCategory, string> = {
  gift_idea: "Ý tưởng quà tặng",
  small_habit: "Thói quen nhỏ",
  food_drink: "Ăn uống",
  other: "Khác",
};

export interface HandbookDrink {
  name: string;
  detail: string;
}

export interface HandbookSize {
  label: string;
  value: string;
}

export interface HandbookAddress {
  id: string;
  label: string;
  fullAddress: string;
  note: string;
}

export interface HandbookCustomField {
  label: string;
  value: string;
}

export interface HandbookProfile {
  avatarDataUrl: string;
  name: string;
  nickname: string;
  birthday: string;
  allergies: string;
  height: string;
  weight: string;
  sizes: HandbookSize[];
  drinks: HandbookDrink[];
  foods: string;
  dislikes: string;
  hobbies: string;
  addresses: HandbookAddress[];
  customFields: HandbookCustomField[];
}

export interface PartnerNote {
  id: string;
  authorId: string;
  category: NoteCategory;
  title: string;
  content: string;
  isSecret: boolean;
  date: string;
  createdAtMs: number;
}

export interface PartnerNoteInput {
  category: NoteCategory;
  title: string;
  content: string;
  isSecret: boolean;
}

export const handbookProfileSchema = z.object({
  avatarDataUrl: z
    .string()
    .max(MAX_SINGLE_IMAGE_DATA_URL, "Ảnh đại diện quá lớn, vui lòng chọn ảnh nhỏ hơn."),
  name: z.string().trim().min(1, "Vui lòng nhập tên.").max(60),
  nickname: z.string().trim().max(40),
  birthday: z.string().trim().max(20),
  allergies: z.string().trim().max(300),
  height: z.string().trim().max(20),
  weight: z.string().trim().max(20),
  sizes: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(20),
        value: z.string().trim().max(20),
      })
    )
    .max(8),
  drinks: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        detail: z.string().trim().max(120),
      })
    )
    .max(10),
  foods: z.string().trim().max(400),
  dislikes: z.string().trim().max(400),
  hobbies: z.string().trim().max(400),
  addresses: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(40),
        fullAddress: z.string().trim().min(1).max(240),
        note: z.string().trim().max(160),
      })
    )
    .max(6),
  customFields: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        value: z.string().trim().max(200),
      })
    )
    .max(10),
});

export const partnerNoteInputSchema = z.object({
  category: z.enum(NOTE_CATEGORIES),
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề ghi chú.").max(100),
  content: z.string().trim().min(1, "Vui lòng nhập nội dung ghi chú.").max(600),
  isSecret: z.boolean(),
});

export function filterVisiblePartnerNotes(
  notes: PartnerNote[],
  viewerUid: string
): PartnerNote[] {
  return notes.filter((note) => !note.isSecret || note.authorId === viewerUid);
}

export function canEditPartnerNote(note: PartnerNote, actorUid: string): boolean {
  return note.authorId === actorUid;
}

export function canEditHandbook(ownerUid: string, actorUid: string): boolean {
  return ownerUid === actorUid;
}

export function createEmptyHandbook(
  name: string,
  nickname = ""
): HandbookProfile {
  return {
    avatarDataUrl: "",
    name: name.trim() || "Hồ sơ của bạn",
    nickname: nickname.trim(),
    birthday: "",
    allergies: "",
    height: "",
    weight: "",
    sizes: [
      { label: "Áo", value: "" },
      { label: "Quần", value: "" },
      { label: "Giày", value: "" },
      { label: "Nhẫn", value: "" },
    ],
    drinks: [],
    foods: "",
    dislikes: "",
    hobbies: "",
    addresses: [],
    customFields: [],
  };
}
