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

export function getDaysBetweenKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split("-").map(Number);
  const [ty, tm, td] = toKey.split("-").map(Number);
  const fromUtc = Date.UTC(fy || 2026, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty || 2026, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function canRestoreStreak(
  state: CoupleStreakState,
  now: Date = new Date()
): boolean {
  if (state.streakDays <= 0) return false;
  const todayKey = toLocalDateKey(now);
  const monthKey = todayKey.slice(0, 7);
  if (state.restoreUsedMonth === monthKey) return false;
  // Missed exactly yesterday means lastActiveDate was 2 days before today
  return getDaysBetweenKeys(state.lastActiveDate, todayKey) === 2;
}

export function getStreakSummary(
  state: CoupleStreakState,
  now: Date = new Date()
): StreakSummary {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);

  const myDoneToday = state.myInteractedDate === todayKey;
  const partnerDoneToday = state.partnerInteractedDate === todayKey;
  const isActiveToday = state.lastActiveDate === todayKey;
  const stillAliveFromYesterday = state.lastActiveDate === yesterdayKey;

  const isBroken =
    state.streakDays > 0 && !isActiveToday && !stillAliveFromYesterday;
  const days = isBroken ? 0 : state.streakDays;
  const canRestore = canRestoreStreak(state, now);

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
    isWaitingPartner:
      !isBroken && !isActiveToday && myDoneToday && !partnerDoneToday,
    isBroken,
    canRestore,
    previousStreak: state.streakDays,
    nextMilestone,
    daysToNextMilestone: Math.max(0, nextMilestone - days),
    progressPercent,
  };
}

export function applyCoupleStreakActivity(
  current: CoupleStreakState,
  actor: "me" | "partner",
  isPaired: boolean,
  now: Date = new Date()
): CoupleStreakState {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const wasAlive =
    current.lastActiveDate === todayKey ||
    current.lastActiveDate === yesterdayKey;

  const baseDays = wasAlive ? current.streakDays : 0;
  const nextMyDate = actor === "me" ? todayKey : current.myInteractedDate;
  const nextPartnerDate =
    actor === "partner" ? todayKey : current.partnerInteractedDate;

  const bothReadyToday = isPaired
    ? nextMyDate === todayKey && nextPartnerDate === todayKey
    : actor === "me"
      ? nextMyDate === todayKey
      : nextPartnerDate === todayKey;

  let nextDays = baseDays;
  let nextLastActive = current.lastActiveDate;

  if (bothReadyToday && current.lastActiveDate !== todayKey) {
    nextDays = baseDays + 1;
    nextLastActive = todayKey;
  } else if (!wasAlive) {
    nextDays = 0;
  }

  return {
    ...current,
    streakDays: nextDays,
    bestStreak: Math.max(current.bestStreak, nextDays),
    lastActiveDate: nextLastActive,
    myInteractedDate: nextMyDate,
    partnerInteractedDate: nextPartnerDate,
  };
}

export function applyStreakRestore(
  current: CoupleStreakState,
  now: Date = new Date(),
  isPaired = true
): CoupleStreakState {
  if (!canRestoreStreak(current, now)) return current;
  const todayKey = toLocalDateKey(now);
  const monthKey = todayKey.slice(0, 7);
  const allToday = isPaired
    ? current.myInteractedDate === todayKey &&
      current.partnerInteractedDate === todayKey
    : current.myInteractedDate === todayKey;

  const restoredDays = current.streakDays + (allToday ? 1 : 0);
  return {
    ...current,
    streakDays: restoredDays,
    bestStreak: Math.max(current.bestStreak, restoredDays),
    lastActiveDate: allToday ? todayKey : shiftDateKey(todayKey, -1),
    restoreUsedMonth: monthKey,
  };
}
