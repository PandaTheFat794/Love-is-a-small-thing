import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseDb } from "@/lib/firebase/client";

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
    .max(180_000, "Ảnh đại diện quá lớn, vui lòng chọn ảnh nhỏ hơn."),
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
    avatarDataUrl: "/images/demo/avatar-mine.jpg",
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

function formatShortDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

export interface CoupleHandbooksResult {
  coupleStatus: "solo" | "active" | "unpair_pending" | "archived";
  partnerUid: string | null;
  mine: HandbookProfile;
  partner: HandbookProfile | null;
}

export async function loadCoupleHandbooks(
  coupleId: string,
  myUid: string,
  fallbackMineName = "Hồ sơ của bạn",
  fallbackMineNickname = ""
): Promise<CoupleHandbooksResult> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const coupleSnap = await getDoc(doc(db, "couples", coupleId));
  const coupleData = (coupleSnap.exists() ? coupleSnap.data() : {}) as {
    status?: CoupleHandbooksResult["coupleStatus"];
    memberIds?: string[];
  };

  const memberIds = coupleData.memberIds ?? [myUid];
  const partnerUid = memberIds.find((id) => id !== myUid) ?? null;
  const coupleStatus = coupleData.status ?? "solo";

  const mineSnap = await getDoc(
    doc(db, "couples", coupleId, "handbooks", myUid)
  );
  const mine = mineSnap.exists()
    ? ({
        ...createEmptyHandbook(fallbackMineName, fallbackMineNickname),
        ...(mineSnap.data() as Partial<HandbookProfile>),
      } satisfies HandbookProfile)
    : createEmptyHandbook(fallbackMineName, fallbackMineNickname);

  let partner: HandbookProfile | null = null;
  if (partnerUid) {
    const partnerSnap = await getDoc(
      doc(db, "couples", coupleId, "handbooks", partnerUid)
    );
    if (partnerSnap.exists()) {
      partner = {
        ...createEmptyHandbook("Người ấy"),
        avatarDataUrl: "/images/demo/avatar-partner.jpg",
        ...(partnerSnap.data() as Partial<HandbookProfile>),
      };
    } else {
      const partnerUserSnap = await getDoc(doc(db, "users", partnerUid));
      const partnerUser = (
        partnerUserSnap.exists() ? partnerUserSnap.data() : {}
      ) as {
        displayName?: string;
        nickname?: string;
      };
      partner = {
        ...createEmptyHandbook(
          partnerUser.displayName || "Người ấy",
          partnerUser.nickname || ""
        ),
        avatarDataUrl: "/images/demo/avatar-partner.jpg",
      };
    }
  }

  return {
    coupleStatus,
    partnerUid,
    mine,
    partner,
  };
}

export async function saveMyHandbook(
  coupleId: string,
  myUid: string,
  profile: HandbookProfile
): Promise<HandbookProfile> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = handbookProfileSchema.parse(profile);
  await setDoc(
    doc(db, "couples", coupleId, "handbooks", myUid),
    {
      ...validated,
      ownerId: myUid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return validated;
}

export async function loadVisiblePartnerNotes(
  coupleId: string,
  viewerUid: string
): Promise<PartnerNote[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(collection(db, "couples", coupleId, "partner_notes"));
  const notes: PartnerNote[] = snap.docs.map((d) => {
    const data = d.data() as {
      authorId?: string;
      category?: NoteCategory;
      title?: string;
      content?: string;
      isSecret?: boolean;
      date?: string;
      createdAtMs?: number;
    };
    return {
      id: d.id,
      authorId: data.authorId ?? "",
      category: NOTE_CATEGORIES.includes(data.category as NoteCategory)
        ? (data.category as NoteCategory)
        : "other",
      title: data.title ?? "",
      content: data.content ?? "",
      isSecret: Boolean(data.isSecret),
      date: data.date ?? formatShortDate(new Date()),
      createdAtMs: data.createdAtMs ?? 0,
    };
  });

  return filterVisiblePartnerNotes(notes, viewerUid).sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );
}

export async function createPartnerNote(
  coupleId: string,
  authorUid: string,
  input: PartnerNoteInput
): Promise<PartnerNote> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = partnerNoteInputSchema.parse(input);
  const now = new Date();
  const dateLabel = formatShortDate(now);
  const createdAtMs = now.getTime();

  const ref = await addDoc(
    collection(db, "couples", coupleId, "partner_notes"),
    {
      authorId: authorUid,
      category: validated.category,
      title: validated.title,
      content: validated.content,
      isSecret: validated.isSecret,
      date: dateLabel,
      createdAtMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
  );

  return {
    id: ref.id,
    authorId: authorUid,
    category: validated.category,
    title: validated.title,
    content: validated.content,
    isSecret: validated.isSecret,
    date: dateLabel,
    createdAtMs,
  };
}

export async function updatePartnerNote(
  coupleId: string,
  noteId: string,
  patch: Partial<Pick<PartnerNote, "isSecret" | "title" | "content" | "category">>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await updateDoc(doc(db, "couples", coupleId, "partner_notes", noteId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePartnerNote(
  coupleId: string,
  noteId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await deleteDoc(doc(db, "couples", coupleId, "partner_notes", noteId));
}
