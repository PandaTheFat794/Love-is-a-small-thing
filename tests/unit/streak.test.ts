import { beforeEach, describe, expect, it } from "vitest";
import {
  createDefaultStreakState,
  getStreakSummary,
  loadStreakState,
  recordMyStreakActivity,
  restoreBrokenStreak,
  saveStreakState,
  shiftDateKey,
  toLocalDateKey,
} from "@/lib/streak/daily-streak";

describe("Daily Couple Streak (TikTok-style)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("seeds default 14-day streak waiting for user interaction today", () => {
    const now = new Date("2026-12-05T10:00:00");
    const state = loadStreakState(now);
    const summary = getStreakSummary(state, now);

    expect(summary.days).toBe(14);
    expect(summary.partnerDoneToday).toBe(true);
    expect(summary.myDoneToday).toBe(false);
    expect(summary.isWaitingMe).toBe(true);
    expect(summary.isActiveToday).toBe(false);
    expect(summary.nextMilestone).toBe(30);
  });

  it("increments streak from 14 to 15 once when user interacts today and stays idempotent", () => {
    const now = new Date("2026-12-05T14:00:00");
    const afterFirst = recordMyStreakActivity(now);
    const firstSummary = getStreakSummary(afterFirst, now);

    expect(firstSummary.days).toBe(15);
    expect(firstSummary.isActiveToday).toBe(true);
    expect(firstSummary.myDoneToday).toBe(true);

    const afterSecond = recordMyStreakActivity(now);
    expect(getStreakSummary(afterSecond, now).days).toBe(15);
  });

  it("detects a broken streak after a missed day and supports 1x/month restore", () => {
    const now = new Date("2026-12-05T10:00:00");
    const todayKey = toLocalDateKey(now);
    const broken = createDefaultStreakState(todayKey);
    broken.lastActiveDate = shiftDateKey(todayKey, -3);
    saveStreakState(broken);

    const brokenSummary = getStreakSummary(loadStreakState(now), now);
    expect(brokenSummary.isBroken).toBe(true);
    expect(brokenSummary.days).toBe(0);
    expect(brokenSummary.canRestore).toBe(true);
    expect(brokenSummary.previousStreak).toBe(14);

    const restored = restoreBrokenStreak(now);
    const restoredSummary = getStreakSummary(restored, now);
    expect(restoredSummary.isBroken).toBe(false);
    expect(restoredSummary.days).toBe(14);
    expect(restoredSummary.canRestore).toBe(false);
  });
});
