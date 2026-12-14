import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  NOTE_CATEGORIES,
  NOTE_CATEGORY_LABELS,
  canEditHandbook,
  canEditPartnerNote,
  createEmptyHandbook,
  filterVisiblePartnerNotes,
  handbookProfileSchema,
  partnerNoteInputSchema,
  type HandbookAddress,
  type HandbookCustomField,
  type HandbookDrink,
  type HandbookProfile,
  type HandbookSize,
  type NoteCategory,
  type PartnerNote,
  type PartnerNoteInput,
} from "@/lib/domain/handbook";
import type { CoupleStatus } from "@/lib/domain/safety";
import { getFirebaseDb } from "@/lib/firebase/client";

export {
  NOTE_CATEGORIES,
  NOTE_CATEGORY_LABELS,
  canEditHandbook,
  canEditPartnerNote,
  createEmptyHandbook,
  filterVisiblePartnerNotes,
  handbookProfileSchema,
  partnerNoteInputSchema,
};
export type {
  HandbookAddress,
  HandbookCustomField,
  HandbookDrink,
  HandbookProfile,
  HandbookSize,
  NoteCategory,
  PartnerNote,
  PartnerNoteInput,
};

function formatShortDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

export interface CoupleHandbooksResult {
  coupleStatus: CoupleStatus;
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const coupleSnap = await getDoc(doc(db, "couples", coupleId));
  const coupleData = (coupleSnap.exists() ? coupleSnap.data() : {}) as {
    status?: CoupleStatus;
    memberIds?: string[];
  };

  const memberIds = coupleData.memberIds ?? [myUid];
  const partnerUid = memberIds.find((id) => id !== myUid) ?? null;
  const coupleStatus = coupleData.status ?? "solo";

  const mineSnap = await getDoc(doc(db, "couples", coupleId, "handbooks", myUid));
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
      partner = createEmptyHandbook(
        partnerUser.displayName || "Người ấy",
        partnerUser.nickname || ""
      );
    }
  }

  return { coupleStatus, partnerUid, mine, partner };
}

export async function saveMyHandbook(
  coupleId: string,
  myUid: string,
  profile: HandbookProfile
): Promise<HandbookProfile> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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

function mapDocToPartnerNote(
  id: string,
  raw: Record<string, unknown>
): PartnerNote {
  const category = raw.category as NoteCategory;
  return {
    id,
    authorId: typeof raw.authorId === "string" ? raw.authorId : "",
    category: NOTE_CATEGORIES.includes(category) ? category : "other",
    title: typeof raw.title === "string" ? raw.title : "",
    content: typeof raw.content === "string" ? raw.content : "",
    isSecret: Boolean(raw.isSecret),
    date: typeof raw.date === "string" ? raw.date : formatShortDate(new Date()),
    createdAtMs: typeof raw.createdAtMs === "number" ? raw.createdAtMs : 0,
  };
}

export async function loadVisiblePartnerNotes(
  coupleId: string,
  viewerUid: string
): Promise<PartnerNote[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const colRef = collection(db, "couples", coupleId, "partner_notes");
  const [sharedSnap, mineSnap] = await Promise.all([
    getDocs(query(colRef, where("isSecret", "==", false))),
    getDocs(query(colRef, where("authorId", "==", viewerUid))),
  ]);

  const byId = new Map<string, PartnerNote>();
  for (const snap of [sharedSnap, mineSnap]) {
    for (const d of snap.docs) {
      byId.set(d.id, mapDocToPartnerNote(d.id, d.data() as Record<string, unknown>));
    }
  }

  return filterVisiblePartnerNotes(Array.from(byId.values()), viewerUid).sort(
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  await deleteDoc(doc(db, "couples", coupleId, "partner_notes", noteId));
}
