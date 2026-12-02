import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { z } from "zod";
import { type ItineraryStop } from "@/lib/date-planner/suggestions";
import { getFirebaseDb } from "@/lib/firebase/client";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface FirestoreDatePlan {
  id: string;
  createdBy: string;
  title: string;
  location: string;
  date: string;
  time: string;
  statusLabel: string;
  itinerary: ItineraryStop[];
  checklist: ChecklistItem[];
  createdAtMs: number;
}

export interface FirestoreBucketItem {
  id: string;
  createdBy: string;
  title: string;
  category: string;
  note: string;
  isDone: boolean;
  createdAtMs: number;
}

export interface FirestoreMilestone {
  id: string;
  createdBy: string;
  title: string;
  milestoneDate: string;
  isRecurringYearly: boolean;
  createdAtMs: number;
}

export interface CoupleHeroSettings {
  coupleName: string;
  anniversaryDate: string | null;
  coverDataUrl: string | null;
}

export const datePlanInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên buổi hẹn.").max(140),
  location: z.string().trim().max(200),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().trim().regex(/^\d{2}:\d{2}$/),
  statusLabel: z.string().trim().max(40),
  itinerary: z
    .array(
      z.object({
        time: z.string().trim().max(20),
        title: z.string().trim().max(140),
        place: z.string().trim().max(200),
        note: z.string().trim().max(300),
        isIndoor: z.boolean(),
        mapsUrl: z.string().trim().max(500),
      })
    )
    .max(10),
  checklist: z
    .array(
      z.object({
        id: z.string().trim().max(80),
        text: z.string().trim().max(200),
        done: z.boolean(),
      })
    )
    .max(20),
});

export const bucketItemInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập điều muốn làm.").max(160),
  category: z.string().trim().min(1).max(40),
  note: z.string().trim().max(300),
});

export const milestoneInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên mốc nhớ.").max(120),
  milestoneDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày mốc nhớ phải theo định dạng YYYY-MM-DD."),
  isRecurringYearly: z.boolean(),
});

export const heroSettingsPatchSchema = z.object({
  anniversaryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  coverDataUrl: z
    .string()
    .max(260_000, "Ảnh bìa quá lớn, vui lòng chọn ảnh nhỏ hơn.")
    .nullable()
    .optional(),
});

export async function loadCoupleHeroSettings(
  coupleId: string
): Promise<CoupleHeroSettings | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const snap = await getDoc(doc(db, "couples", coupleId));
  if (!snap.exists()) return null;
  const data = snap.data() as {
    name?: string;
    anniversaryDate?: string | null;
    coverDataUrl?: string | null;
  };

  return {
    coupleName: data.name ?? "Bạn & Người ấy",
    anniversaryDate: data.anniversaryDate ?? null,
    coverDataUrl: data.coverDataUrl ?? null,
  };
}

export async function updateCoupleHeroSettings(
  coupleId: string,
  patch: z.input<typeof heroSettingsPatchSchema>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = heroSettingsPatchSchema.parse(patch);
  await updateDoc(doc(db, "couples", coupleId), {
    ...validated,
    updatedAt: serverTimestamp(),
  });
}

export async function loadDatePlans(
  coupleId: string
): Promise<FirestoreDatePlan[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "date_plans"),
      orderBy("createdAtMs", "desc")
    )
  );

  return snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreDatePlan>;
    return {
      id: d.id,
      createdBy: data.createdBy ?? "",
      title: data.title ?? "",
      location: data.location ?? "",
      date: data.date ?? "",
      time: data.time ?? "19:00",
      statusLabel: data.statusLabel ?? "Đã lên lịch",
      itinerary: Array.isArray(data.itinerary) ? data.itinerary : [],
      checklist: Array.isArray(data.checklist) ? data.checklist : [],
      createdAtMs: data.createdAtMs ?? 0,
    };
  });
}

export async function createDatePlan(
  coupleId: string,
  creatorUid: string,
  input: z.input<typeof datePlanInputSchema>
): Promise<FirestoreDatePlan> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = datePlanInputSchema.parse(input);
  const createdAtMs = Date.now();
  const payload = {
    createdBy: creatorUid,
    ...validated,
    createdAtMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "date_plans"),
    payload
  );

  return {
    id: ref.id,
    ...payload,
  };
}

export async function updateDatePlan(
  coupleId: string,
  planId: string,
  patch: Partial<
    Pick<
      FirestoreDatePlan,
      "title" | "location" | "date" | "statusLabel" | "itinerary" | "checklist"
    >
  >
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await updateDoc(doc(db, "couples", coupleId, "date_plans", planId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function loadBucketList(
  coupleId: string
): Promise<FirestoreBucketItem[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "bucket_list"),
      orderBy("createdAtMs", "desc")
    )
  );

  return snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreBucketItem>;
    return {
      id: d.id,
      createdBy: data.createdBy ?? "",
      title: data.title ?? "",
      category: data.category ?? "Đi chơi",
      note: data.note ?? "",
      isDone: Boolean(data.isDone),
      createdAtMs: data.createdAtMs ?? 0,
    };
  });
}

export async function createBucketItem(
  coupleId: string,
  creatorUid: string,
  input: z.input<typeof bucketItemInputSchema>
): Promise<FirestoreBucketItem> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = bucketItemInputSchema.parse(input);
  const createdAtMs = Date.now();
  const payload = {
    createdBy: creatorUid,
    ...validated,
    isDone: false,
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "bucket_list"),
    payload
  );

  return {
    id: ref.id,
    ...payload,
  };
}

export async function loadMilestones(
  coupleId: string
): Promise<FirestoreMilestone[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "milestones"),
      orderBy("createdAtMs", "desc")
    )
  );

  return snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreMilestone>;
    return {
      id: d.id,
      createdBy: data.createdBy ?? "",
      title: data.title ?? "",
      milestoneDate: data.milestoneDate ?? "",
      isRecurringYearly: Boolean(data.isRecurringYearly),
      createdAtMs: data.createdAtMs ?? 0,
    };
  });
}

export async function createMilestone(
  coupleId: string,
  creatorUid: string,
  input: z.input<typeof milestoneInputSchema>
): Promise<FirestoreMilestone> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const validated = milestoneInputSchema.parse(input);
  const createdAtMs = Date.now();
  const payload = {
    createdBy: creatorUid,
    ...validated,
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "milestones"),
    payload
  );

  return {
    id: ref.id,
    ...payload,
  };
}
