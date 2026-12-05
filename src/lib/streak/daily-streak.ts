export interface CoupleStreakState {
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string;
  myInteractedDate: string | null;
  partnerInteractedDate: string | null;
  restoreUsedMonth: string | null;
}

export interface StreakSummary {
  days: number;
  bestStreak: number;
  isActiveToday: boolean;
  myDoneToday: boolean;
  partnerDoneToday: boolean;
  isWaitingMe: boolean;
  isWaitingPartner: boolean;
  isBroken: boolean;
  canRestore: boolean;
  previousStreak: number;
  nextMilestone: number;
  daysToNextMilestone: number;
  progressPercent: number;
}

const STORAGE_KEY = "smallthing_couple_streak_v1";
export const STREAK_UPDATED_EVENT = "smallthing:streak-updated";
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365] as const;

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays);
  const shifted = new Date(utc);
  const sy = shifted.getUTCFullYear();
  const sm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const sd = String(shifted.getUTCDate()).padStart(2, "0");
  return `${sy}-${sm}-${sd}`;
}

export function createDefaultStreakState(
  todayKey: string = toLocalDateKey()
): CoupleStreakState {
  return {
    streakDays: 14,
    bestStreak: 14,
    lastActiveDate: shiftDateKey(todayKey, -1),
    myInteractedDate: null,
    partnerInteractedDate: todayKey,
    restoreUsedMonth: null,
  };
}

export function loadStreakState(now: Date = new Date()): CoupleStreakState {
  const todayKey = toLocalDateKey(now);
  if (typeof window === "undefined") {
    return createDefaultStreakState(todayKey);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStreakState(todayKey);
    const parsed = JSON.parse(raw) as Partial<CoupleStreakState>;
    if (
      typeof parsed.streakDays === "number" &&
      typeof parsed.lastActiveDate === "string"
    ) {
      return {
        streakDays: Math.max(0, parsed.streakDays),
        bestStreak: Math.max(
          parsed.streakDays,
          typeof parsed.bestStreak === "number" ? parsed.bestStreak : 0
        ),
        lastActiveDate: parsed.lastActiveDate,
        myInteractedDate: parsed.myInteractedDate ?? null,
        partnerInteractedDate: parsed.partnerInteractedDate ?? null,
        restoreUsedMonth: parsed.restoreUsedMonth ?? null,
      };
    }
    return createDefaultStreakState(todayKey);
  } catch {
    return createDefaultStreakState(todayKey);
  }
}

export function saveStreakState(state: CoupleStreakState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(STREAK_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function getStreakSummary(
  state: CoupleStreakState,
  now: Date = new Date()
): StreakSummary {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const monthKey = todayKey.slice(0, 7);

  const myDoneToday = state.myInteractedDate === todayKey;
  const partnerDoneToday = state.partnerInteractedDate === todayKey;
  const isActiveToday = state.lastActiveDate === todayKey;

  const stillAliveFromYesterday = state.lastActiveDate === yesterdayKey;
  const isBroken =
    state.streakDays > 0 && !isActiveToday && !stillAliveFromYesterday;

  const days = isBroken ? 0 : state.streakDays;
  const canRestore =
    isBroken &&
    state.streakDays > 0 &&
    state.restoreUsedMonth !== monthKey;

  const nextMilestone =
    STREAK_MILESTONES.find((m) => m > days) ??
    Math.ceil((days + 1) / 100) * 100;
  const prevMilestone =
    [...STREAK_MILESTONES].reverse().find((m) => m <= days) ?? 0;
  const span = Math.max(1, nextMilestone - prevMilestone);
  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round(((days - prevMilestone) / span) * 100))
  );

  return {
    days,
    bestStreak: Math.max(state.bestStreak, days),
    isActiveToday,
    myDoneToday,
    partnerDoneToday,
    isWaitingMe: !isBroken && !isActiveToday && !myDoneToday,
    isWaitingPartner: !isBroken && !isActiveToday && myDoneToday && !partnerDoneToday,
    isBroken,
    canRestore,
    previousStreak: state.streakDays,
    nextMilestone,
    daysToNextMilestone: Math.max(0, nextMilestone - days),
    progressPercent,
  };
}

export function recordMyStreakActivity(
  now: Date = new Date()
): CoupleStreakState {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const current = loadStreakState(now);

  const wasAlive =
    current.lastActiveDate === todayKey ||
    current.lastActiveDate === yesterdayKey;

  const baseDays = wasAlive ? current.streakDays : 0;
  const bothInteractedToday = current.partnerInteractedDate === todayKey;

  let nextDays = baseDays;
  let nextLastActive = current.lastActiveDate;

  if (bothInteractedToday && current.lastActiveDate !== todayKey) {
    nextDays = baseDays + 1;
    nextLastActive = todayKey;
  } else if (!wasAlive) {
    // Broken earlier and only I interacted today: count day 1 once partner also interacts, or reset pending
    nextDays = 0;
  }

  const nextState: CoupleStreakState = {
    ...current,
    streakDays: nextDays,
    bestStreak: Math.max(current.bestStreak, nextDays),
    lastActiveDate: nextLastActive,
    myInteractedDate: todayKey,
  };

  saveStreakState(nextState);
  return nextState;
}

export function restoreBrokenStreak(now: Date = new Date()): CoupleStreakState {
  const todayKey = toLocalDateKey(now);
  const current = loadStreakState(now);
  const summary = getStreakSummary(current, now);
  if (!summary.canRestore) return current;

  const monthKey = todayKey.slice(0, 7);
  const restoredDays = current.streakDays + (current.myInteractedDate === todayKey && current.partnerInteractedDate === todayKey ? 1 : 0);

  const nextState: CoupleStreakState = {
    ...current,
    streakDays: restoredDays,
    bestStreak: Math.max(current.bestStreak, restoredDays),
    lastActiveDate:
      current.myInteractedDate === todayKey &&
      current.partnerInteractedDate === todayKey
        ? todayKey
        : shiftDateKey(todayKey, -1),
    restoreUsedMonth: monthKey,
  };

  saveStreakState(nextState);
  return nextState;
}
