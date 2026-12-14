import type { FirestoreChatMessage } from "@/lib/domain/chat";
import type {
  FirestoreBucketItem,
  FirestoreDatePlan,
  FirestoreMilestone,
} from "@/lib/domain/dates";
import type { FirestoreExpense } from "@/lib/domain/expenses";
import type { HandbookProfile, PartnerNote } from "@/lib/domain/handbook";
import type {
  FirestoreMemory,
  FirestoreVisitedPlace,
} from "@/lib/domain/memories";
import type { PreviewSafetyState } from "@/lib/domain/safety";
import {
  applyCoupleStreakActivity,
  applyStreakRestore,
  toLocalDateKey,
  type CoupleStreakState,
} from "@/lib/domain/streak";
import {
  DEFAULT_SPACE_BACKGROUND,
  type SpaceBackgroundConfig,
} from "@/lib/domain/theme";
import {
  PREVIEW_ANNIVERSARY_DEFAULT,
  PREVIEW_BUCKET_LIST,
  PREVIEW_COVER_DEFAULT,
  PREVIEW_DATE_PLANS,
  PREVIEW_EXPENSES,
  PREVIEW_MEMORIES,
  PREVIEW_MESSAGES,
  PREVIEW_MILESTONES,
  PREVIEW_MINE_HANDBOOK,
  PREVIEW_NOTES,
  PREVIEW_PARTNER_HANDBOOK,
  PREVIEW_SPACE_LABEL,
  PREVIEW_VISITED_PLACES,
  createDefaultPreviewStreak,
} from "@/lib/preview/fixtures";

export { PREVIEW_SPACE_LABEL, PREVIEW_PARTNER_HANDBOOK, PREVIEW_COVER_DEFAULT };

export const PREVIEW_UPDATED_EVENT = "smallthing:preview-updated";
export const SAFETY_UPDATED_EVENT = "smallthing:safety-changed";

const KEYS = {
  mineHandbook: "smallthing_v2_preview_mine",
  partnerAvatar: "smallthing_v2_preview_partner_avatar",
  notes: "smallthing_v2_preview_notes",
  memories: "smallthing_v2_preview_memories",
  places: "smallthing_v2_preview_places",
  messages: "smallthing_v2_preview_messages",
  missYouCount: "smallthing_v2_preview_miss_you",
  datePlans: "smallthing_v2_preview_dates",
  bucketList: "smallthing_v2_preview_bucket",
  milestones: "smallthing_v2_preview_milestones",
  expenses: "smallthing_v2_preview_expenses",
  streak: "smallthing_v2_preview_streak",
  mood: "smallthing_v2_preview_mood",
  stories: "liast:preview:stories",
  safety: "smallthing_v2_preview_safety",
  cover: "smallthing_v2_preview_cover",
  anniversary: "smallthing_v2_preview_anniversary",
  background: "smallthing_v2_preview_bg",
  inviteCode: "smallthing_v2_preview_invite",
} as const;

export interface PreviewDailyMood {
  mood: string;
  note: string;
  date: string;
}

export interface PreviewStoryEntry {
  text: string;
  photoUrl: string | null;
  createdAtMs: number;
  expiresAtMs: number;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
  } catch {
    // Storage quota unavailable
  }
}

export function loadPreviewMineHandbook(): HandbookProfile {
  return readJson(KEYS.mineHandbook, PREVIEW_MINE_HANDBOOK);
}

export function savePreviewMineHandbook(profile: HandbookProfile): void {
  writeJson(KEYS.mineHandbook, profile);
}

export function loadPreviewPartnerAvatar(): string {
  if (typeof window === "undefined") return PREVIEW_PARTNER_HANDBOOK.avatarDataUrl;
  return (
    window.localStorage.getItem(KEYS.partnerAvatar) ||
    PREVIEW_PARTNER_HANDBOOK.avatarDataUrl
  );
}

export function savePreviewPartnerAvatar(dataUrl: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.partnerAvatar, dataUrl);
    window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
  } catch {
    // Storage quota unavailable
  }
}

export function loadPreviewNotes(): PartnerNote[] {
  return readJson(KEYS.notes, PREVIEW_NOTES);
}

export function savePreviewNotes(notes: PartnerNote[]): void {
  writeJson(KEYS.notes, notes);
}

export function loadPreviewMemories(): FirestoreMemory[] {
  return readJson(KEYS.memories, PREVIEW_MEMORIES);
}

export function savePreviewMemories(items: FirestoreMemory[]): void {
  writeJson(KEYS.memories, items);
}

export function loadPreviewVisitedPlaces(): FirestoreVisitedPlace[] {
  return readJson(KEYS.places, PREVIEW_VISITED_PLACES);
}

export function savePreviewVisitedPlaces(items: FirestoreVisitedPlace[]): void {
  writeJson(KEYS.places, items);
}

export function loadPreviewMessages(): FirestoreChatMessage[] {
  return readJson(KEYS.messages, PREVIEW_MESSAGES);
}

export function savePreviewMessages(items: FirestoreChatMessage[]): void {
  writeJson(KEYS.messages, items);
}

export function loadPreviewMissYouCount(now: Date = new Date()): number {
  const today = toLocalDateKey(now);
  const stored = readJson<{ date: string; count: number }>(KEYS.missYouCount, {
    date: today,
    count: 0,
  });
  return stored.date === today ? stored.count : 0;
}

export function incrementPreviewMissYou(now: Date = new Date()): number {
  const today = toLocalDateKey(now);
  const next = loadPreviewMissYouCount(now) + 1;
  writeJson(KEYS.missYouCount, { date: today, count: next });
  return next;
}

export function loadPreviewDatePlans(): FirestoreDatePlan[] {
  return readJson(KEYS.datePlans, PREVIEW_DATE_PLANS);
}

export function savePreviewDatePlans(items: FirestoreDatePlan[]): void {
  writeJson(KEYS.datePlans, items);
}

export function loadPreviewBucketList(): FirestoreBucketItem[] {
  return readJson(KEYS.bucketList, PREVIEW_BUCKET_LIST);
}

export function savePreviewBucketList(items: FirestoreBucketItem[]): void {
  writeJson(KEYS.bucketList, items);
}

export function loadPreviewMilestones(): FirestoreMilestone[] {
  return readJson(KEYS.milestones, PREVIEW_MILESTONES);
}

export function savePreviewMilestones(items: FirestoreMilestone[]): void {
  writeJson(KEYS.milestones, items);
}

export function loadPreviewExpenses(): FirestoreExpense[] {
  return readJson(KEYS.expenses, PREVIEW_EXPENSES);
}

export function savePreviewExpenses(items: FirestoreExpense[]): void {
  writeJson(KEYS.expenses, items);
}

export function loadPreviewStreak(now: Date = new Date()): CoupleStreakState {
  return readJson(KEYS.streak, createDefaultPreviewStreak(now));
}

export function recordPreviewStreakActivity(
  now: Date = new Date()
): CoupleStreakState {
  const next = applyCoupleStreakActivity(
    loadPreviewStreak(now),
    "me",
    true,
    now
  );
  writeJson(KEYS.streak, next);
  return next;
}

export function restorePreviewStreak(now: Date = new Date()): CoupleStreakState {
  const next = applyStreakRestore(loadPreviewStreak(now), now, true);
  writeJson(KEYS.streak, next);
  return next;
}

export function loadPreviewDailyMood(now: Date = new Date()): PreviewDailyMood {
  const today = toLocalDateKey(now);
  return readJson(KEYS.mood, {
    mood: "Vui vẻ",
    note: "Hôm nay trời mát, chỉ mong mau tới chiều đi uống trà.",
    date: today,
  });
}

export function savePreviewDailyMood(
  mood: string,
  note: string,
  now: Date = new Date()
): void {
  writeJson(KEYS.mood, { mood, note, date: toLocalDateKey(now) });
}

const STORY_TTL_MS = 24 * 60 * 60 * 1000;

export function loadPreviewMyStory(nowMs: number = Date.now()): PreviewStoryEntry | null {
  const stored = readJson<PreviewStoryEntry | null>(KEYS.stories, null);
  if (!stored || stored.expiresAtMs <= nowMs) return null;
  return stored;
}

export function savePreviewMyStory(story: PreviewStoryEntry | null): void {
  if (typeof window === "undefined") return;
  if (!story) {
    try {
      window.localStorage.removeItem(KEYS.stories);
      window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
    } catch {
      // Storage unavailable
    }
    return;
  }
  writeJson(KEYS.stories, story);
}

export function loadPreviewPartnerStory(nowMs: number = Date.now()): PreviewStoryEntry {
  const createdAtMs = nowMs - 2 * 60 * 60 * 1000;
  return {
    text: "Góc quán quen chiều nay nắng đẹp ghê, xong việc qua đây nha!",
    photoUrl: "/images/demo/coffee-date.jpg",
    createdAtMs,
    expiresAtMs: createdAtMs + STORY_TTL_MS,
  };
}

export function loadPreviewSafetyState(): PreviewSafetyState {
  return readJson(KEYS.safety, {
    status: "active",
    unpairEffectiveAt: null,
    unpairEffectiveAtMs: null,
    archiveExpiresAt: null,
    archiveExpiresAtMs: null,
  });
}

export function savePreviewSafetyState(state: PreviewSafetyState): void {
  writeJson(KEYS.safety, state);
}

export function clearPreviewSafetyState(): void {
  savePreviewSafetyState({
    status: "active",
    unpairEffectiveAt: null,
    unpairEffectiveAtMs: null,
    archiveExpiresAt: null,
    archiveExpiresAtMs: null,
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
  }
}

export function loadPreviewCoverDataUrl(): string {
  if (typeof window === "undefined") return PREVIEW_COVER_DEFAULT;
  return window.localStorage.getItem(KEYS.cover) || PREVIEW_COVER_DEFAULT;
}

export function savePreviewCoverDataUrl(dataUrl: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (dataUrl) window.localStorage.setItem(KEYS.cover, dataUrl);
    else window.localStorage.removeItem(KEYS.cover);
    window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
  } catch {
    // Storage quota unavailable
  }
}

export function loadPreviewAnniversaryDate(): string {
  if (typeof window === "undefined") return PREVIEW_ANNIVERSARY_DEFAULT;
  return (
    window.localStorage.getItem(KEYS.anniversary) || PREVIEW_ANNIVERSARY_DEFAULT
  );
}

export function savePreviewAnniversaryDate(date: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.anniversary, date);
    window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
  } catch {
    // Storage unavailable
  }
}

export function loadPreviewBackground(): SpaceBackgroundConfig {
  return readJson(KEYS.background, DEFAULT_SPACE_BACKGROUND);
}

export function savePreviewBackground(config: SpaceBackgroundConfig): void {
  writeJson(KEYS.background, config);
}

export function loadPreviewInviteCode(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEYS.inviteCode);
}

export function savePreviewInviteCode(code: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.inviteCode, code);
  } catch {
    // Storage unavailable
  }
}

export function resetPreviewData(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of Object.values(KEYS)) {
      window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new Event(PREVIEW_UPDATED_EVENT));
    window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
  } catch {
    // Storage unavailable
  }
}
