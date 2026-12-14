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
import {
  bucketItemInputSchema,
  datePlanInputSchema,
  heroSettingsPatchSchema,
  milestoneInputSchema,
  type ChecklistItem,
  type CoupleHeroSettings,
  type FirestoreBucketItem,
  type FirestoreDatePlan,
  type FirestoreMilestone,
} from "@/lib/domain/dates";
import { getFirebaseDb } from "@/lib/firebase/client";

export {
  bucketItemInputSchema,
  datePlanInputSchema,
  heroSettingsPatchSchema,
  milestoneInputSchema,
};
export type {
  ChecklistItem,
  CoupleHeroSettings,
  FirestoreBucketItem,
  FirestoreDatePlan,
  FirestoreMilestone,
};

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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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

export async function toggleBucketItemDone(
  coupleId: string,
  itemId: string,
  isDone: boolean
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  await updateDoc(doc(db, "couples", coupleId, "bucket_list", itemId), {
    isDone,
    updatedAt: serverTimestamp(),
  });
}

export async function loadMilestones(
  coupleId: string
): Promise<FirestoreMilestone[]> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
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
