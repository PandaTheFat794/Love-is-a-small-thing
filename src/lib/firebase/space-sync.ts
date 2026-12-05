import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseDb } from "@/lib/firebase/client";
import {
  shiftDateKey,
  toLocalDateKey,
  type CoupleStreakState,
} from "@/lib/streak/daily-streak";
import {
  DEFAULT_SPACE_BACKGROUND,
  type SpaceBackgroundConfig,
} from "@/lib/theme/space-background";

export interface DailyMoodEntry {
  uid: string;
  authorName: string;
  mood: string;
  note: string;
  updatedDate: string;
  updatedAtMs: number;
}

export interface CloudStreakDoc {
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string;
  activeDatesByUid: Record<string, string>;
  restoreUsedMonth: string | null;
}

export const spaceBackgroundConfigSchema = z.object({
  preset: z.enum(["petal", "gradient", "grain", "photo"]),
  customPhotoDataUrl: z
    .string()
    .max(260_000, "Ảnh nền hơi lớn, bạn hãy chọn ảnh nhẹ hơn nhé.")
    .nullable(),
  tintOpacity: z.number().int().min(25).max(90),
});

export const dailyMoodInputSchema = z.object({
  mood: z.string().trim().min(1).max(40),
  note: z.string().trim().max(120),
});

function parseBackground(raw: unknown): SpaceBackgroundConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const parsed = spaceBackgroundConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function mapCloudStreakToState(
  cloud: Partial<CloudStreakDoc> | undefined,
  myUid: string,
  now: Date = new Date()
): CoupleStreakState {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (!cloud) {
    return {
      streakDays: 0,
      bestStreak: 0,
      lastActiveDate: yesterdayKey,
      myInteractedDate: null,
      partnerInteractedDate: null,
      restoreUsedMonth: null,
    };
  }
  const activeDates = cloud.activeDatesByUid ?? {};
  const myInteractedDate = activeDates[myUid] ?? null;
  const partnerDates = Object.entries(activeDates)
    .filter(([uid]) => uid !== myUid)
    .map(([, d]) => d);
  const partnerInteractedDate = partnerDates.includes(todayKey)
    ? todayKey
    : partnerDates[0] ?? null;

  return {
    streakDays: Math.max(0, cloud.streakDays ?? 0),
    bestStreak: Math.max(cloud.streakDays ?? 0, cloud.bestStreak ?? 0),
    lastActiveDate: cloud.lastActiveDate ?? yesterdayKey,
    myInteractedDate,
    partnerInteractedDate,
    restoreUsedMonth: cloud.restoreUsedMonth ?? null,
  };
}

export function subscribeCoupleBackgroundConfig(
  coupleId: string,
  onConfig: (config: SpaceBackgroundConfig) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  return onSnapshot(doc(db, "couples", coupleId), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data() as { backgroundConfig?: unknown };
    const parsed = parseBackground(data.backgroundConfig);
    if (parsed) {
      onConfig(parsed);
    }
  });
}

export async function saveCoupleBackgroundConfig(
  coupleId: string,
  config: SpaceBackgroundConfig
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const validated = spaceBackgroundConfigSchema.parse({
    preset: config.preset ?? DEFAULT_SPACE_BACKGROUND.preset,
    customPhotoDataUrl: config.customPhotoDataUrl,
    tintOpacity: config.tintOpacity,
  });

  await updateDoc(doc(db, "couples", coupleId), {
    backgroundConfig: validated,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeCoupleMoods(
  coupleId: string,
  myUid: string,
  onMoods: (result: { mine: DailyMoodEntry | null; partner: DailyMoodEntry | null }) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  return onSnapshot(collection(db, "couples", coupleId, "daily_moods"), (snap) => {
    let mine: DailyMoodEntry | null = null;
    let partner: DailyMoodEntry | null = null;

    for (const d of snap.docs) {
      const data = d.data() as Partial<DailyMoodEntry>;
      const entry: DailyMoodEntry = {
        uid: d.id,
        authorName: data.authorName ?? "Người ấy",
        mood: data.mood ?? "Vui vẻ",
        note: data.note ?? "",
        updatedDate: data.updatedDate ?? "",
        updatedAtMs: data.updatedAtMs ?? 0,
      };
      if (d.id === myUid) {
        mine = entry;
      } else {
        partner = entry;
      }
    }

    onMoods({ mine, partner });
  });
}

export async function saveMyDailyMood(
  coupleId: string,
  uid: string,
  authorName: string,
  mood: string,
  note: string,
  now: Date = new Date()
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const validated = dailyMoodInputSchema.parse({ mood, note });
  await setDoc(doc(db, "couples", coupleId, "daily_moods", uid), {
    uid,
    authorName: authorName.trim() || "Bạn",
    mood: validated.mood,
    note: validated.note,
    updatedDate: toLocalDateKey(now),
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
}

export async function loadCoupleMoods(
  coupleId: string,
  myUid: string
): Promise<{ mine: DailyMoodEntry | null; partner: DailyMoodEntry | null }> {
  const db = getFirebaseDb();
  if (!db) return { mine: null, partner: null };

  const snap = await getDocs(collection(db, "couples", coupleId, "daily_moods"));
  let mine: DailyMoodEntry | null = null;
  let partner: DailyMoodEntry | null = null;
  for (const d of snap.docs) {
    const data = d.data() as Partial<DailyMoodEntry>;
    const entry: DailyMoodEntry = {
      uid: d.id,
      authorName: data.authorName ?? "Người ấy",
      mood: data.mood ?? "Vui vẻ",
      note: data.note ?? "",
      updatedDate: data.updatedDate ?? "",
      updatedAtMs: data.updatedAtMs ?? 0,
    };
    if (d.id === myUid) mine = entry;
    else partner = entry;
  }
  return { mine, partner };
}

export function subscribeCoupleStreak(
  coupleId: string,
  myUid: string,
  onStreak: (state: CoupleStreakState) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  return onSnapshot(doc(db, "couples", coupleId), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data() as { streak?: Partial<CloudStreakDoc> };
    onStreak(mapCloudStreakToState(data.streak, myUid));
  });
}

export async function recordCloudStreakActivity(
  coupleId: string,
  uid: string,
  now: Date = new Date()
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);

  await runTransaction(db, async (tx) => {
    const ref = doc(db, "couples", coupleId);
    const snap = await tx.get(ref);
    if (!snap.exists()) return;

    const data = snap.data() as {
      memberIds?: string[];
      streak?: Partial<CloudStreakDoc>;
    };
    const memberIds = data.memberIds ?? [uid];
    const current = data.streak ?? {};
    const activeDates = {
      ...(current.activeDatesByUid ?? {}),
      [uid]: todayKey,
    };

    const prevLast = current.lastActiveDate ?? yesterdayKey;
    const prevDays = Math.max(0, current.streakDays ?? 0);
    const wasAlive = prevLast === todayKey || prevLast === yesterdayKey;
    const baseDays = wasAlive ? prevDays : 0;

    const isPaired = memberIds.length >= 2;
    const partnerDoneToday = isPaired
      ? memberIds.some((id) => id !== uid && activeDates[id] === todayKey)
      : true;

    let nextDays = baseDays;
    let nextLast = prevLast;

    if (partnerDoneToday && prevLast !== todayKey) {
      nextDays = baseDays + 1;
      nextLast = todayKey;
    }

    const nextBest = Math.max(current.bestStreak ?? 0, nextDays);

    tx.update(ref, {
      streak: {
        streakDays: nextDays,
        bestStreak: nextBest,
        lastActiveDate: nextLast,
        activeDatesByUid: activeDates,
        restoreUsedMonth: current.restoreUsedMonth ?? null,
      } satisfies CloudStreakDoc,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function restoreCloudBrokenStreak(
  coupleId: string,
  uid: string,
  now: Date = new Date()
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const monthKey = todayKey.slice(0, 7);

  await runTransaction(db, async (tx) => {
    const ref = doc(db, "couples", coupleId);
    const snap = await tx.get(ref);
    if (!snap.exists()) return;

    const data = snap.data() as {
      memberIds?: string[];
      streak?: Partial<CloudStreakDoc>;
    };
    const memberIds = data.memberIds ?? [uid];
    const current = data.streak;
    if (!current || (current.streakDays ?? 0) <= 0) return;
    if (current.restoreUsedMonth === monthKey) return;

    const activeDates = current.activeDatesByUid ?? {};
    const allToday =
      memberIds.length >= 2
        ? memberIds.every((id) => activeDates[id] === todayKey)
        : activeDates[uid] === todayKey;

    const restoredDays = current.streakDays! + (allToday ? 1 : 0);

    tx.update(ref, {
      streak: {
        streakDays: restoredDays,
        bestStreak: Math.max(current.bestStreak ?? 0, restoredDays),
        lastActiveDate: allToday ? todayKey : yesterdayKey,
        activeDatesByUid: activeDates,
        restoreUsedMonth: monthKey,
      } satisfies CloudStreakDoc,
      updatedAt: serverTimestamp(),
    });
  });
}
