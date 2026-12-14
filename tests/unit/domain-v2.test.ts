import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_ID,
  THEME_IDS,
  spaceBackgroundConfigSchema,
} from "@/lib/domain/theme";
import {
  INVITE_CODE_LENGTH,
  generateInviteCode,
  normalizeInviteCode,
} from "@/lib/domain/invite";
import {
  MAX_PIN_ATTEMPTS,
  PIN_LOCKOUT_MS,
  createPinRecord,
  getPinLockoutState,
  recordPinFailure,
  resetPinFailures,
  verifyPin,
} from "@/lib/domain/pin-lock";
import {
  createEmptyHandbook,
  filterVisiblePartnerNotes,
  handbookProfileSchema,
} from "@/lib/domain/handbook";
import {
  MAX_MEMORY_IMAGES,
  MAX_MEMORY_TOTAL_IMAGES_LEN,
  canInteractWithMemory,
  filterVisibleMemories,
  memoryInputSchema,
  normalizeMemoryImages,
  type FirestoreMemory,
} from "@/lib/domain/memories";
import {
  MAX_CHAT_AUDIO_LEN,
  MAX_CHAT_PHOTO_LEN,
  chatMessageInputSchema,
} from "@/lib/domain/chat";
import {
  EXPENSE_SPLIT_MODES,
  computeExpenseSummary,
  type FirestoreExpense,
} from "@/lib/domain/expenses";
import {
  applyCoupleStreakActivity,
  applyStreakRestore,
  canRestoreStreak,
  getDaysBetweenKeys,
  type CoupleStreakState,
} from "@/lib/domain/streak";
import {
  buildCoupleExportPayload,
  computeArchiveTiming,
  computeUnpairTiming,
  isUnpairDue,
} from "@/lib/domain/safety";
import {
  estimateDataUrlBytes,
  validateCompressedImageDataUrl,
} from "@/lib/domain/media";
import {
  buildDatePlanIcs,
  buildUnavailableWeatherForecast,
  calculateLoveDays,
  classifyWeatherDay,
  generateDateSuggestions,
} from "@/lib/domain/dates";
import {
  PREVIEW_SPACE_LABEL,
  loadPreviewExpenses,
  savePreviewExpenses,
} from "@/lib/preview/store";

describe("Task 1: Single-source domain layer & isolated preview store", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("enforces multi-photo memory limits (1..4 photos, <= 720 KB total) and legacy image migration", () => {
    const img = `data:image/webp;base64,${"A".repeat(1000)}`;
    expect(
      memoryInputSchema.safeParse({
        title: "Chiều Tây Hồ",
        content: "Nắng nhẹ",
        location: "Hà Nội",
        images: [img, img, img, img],
        isPrivate: false,
      }).success
    ).toBe(true);

    expect(
      memoryInputSchema.safeParse({
        title: "Trống ảnh",
        content: "",
        location: "",
        images: [],
        isPrivate: false,
      }).success
    ).toBe(false);

    expect(
      memoryInputSchema.safeParse({
        title: "Quá 4 ảnh",
        content: "",
        location: "",
        images: [img, img, img, img, img],
        isPrivate: false,
      }).success
    ).toBe(false);
    expect(MAX_MEMORY_IMAGES).toBe(4);

    const oversizedSingle = `data:image/webp;base64,${"A".repeat(220_005)}`;
    expect(
      memoryInputSchema.safeParse({
        title: "Ảnh quá nặng",
        content: "",
        location: "",
        images: [oversizedSingle],
        isPrivate: false,
      }).success
    ).toBe(false);

    const heavyEach = `data:image/webp;base64,${"A".repeat(190_000)}`;
    expect(MAX_MEMORY_TOTAL_IMAGES_LEN).toBe(720_000);
    expect(
      memoryInputSchema.safeParse({
        title: "Tổng 4 ảnh > 720KB",
        content: "",
        location: "",
        images: [heavyEach, heavyEach, heavyEach, heavyEach],
        isPrivate: false,
      }).success
    ).toBe(false);

    expect(normalizeMemoryImages({ image: img })).toEqual([img]);
    expect(normalizeMemoryImages({ images: [img, img] })).toEqual([img, img]);

    const items: FirestoreMemory[] = [
      {
        id: "m1",
        authorId: "u2",
        authorName: "Đối phương",
        authorAvatar: "",
        date: "13/12",
        title: "Riêng tư",
        content: "Bí mật",
        location: "",
        images: [img],
        isPrivate: true,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 1,
      },
      {
        id: "m2",
        authorId: "u2",
        authorName: "Đối phương",
        authorAvatar: "",
        date: "13/12",
        title: "Chung",
        content: "Công khai",
        location: "",
        images: [img],
        isPrivate: false,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 2,
      },
    ];
    expect(filterVisibleMemories(items, "u1").map((m) => m.id)).toEqual(["m2"]);
    expect(canInteractWithMemory(items[0]!)).toBe(false);
  });

  it("validates media byte budget, avatar/cover/chat payload caps", () => {
    const okDataUrl = `data:image/webp;base64,${"B".repeat(10_000)}`;
    expect(estimateDataUrlBytes(okDataUrl)).toBeLessThan(160_000);
    expect(validateCompressedImageDataUrl(okDataUrl).ok).toBe(true);

    const tooLargeBin = `data:image/webp;base64,${"B".repeat(216_000)}`;
    expect(estimateDataUrlBytes(tooLargeBin)).toBeGreaterThan(160_000);
    expect(validateCompressedImageDataUrl(tooLargeBin).ok).toBe(false);

    const emptyHb = createEmptyHandbook("Lan");
    expect(emptyHb.avatarDataUrl).toBe("");
    expect(
      handbookProfileSchema.safeParse({
        ...emptyHb,
        avatarDataUrl: "A".repeat(220_001),
      }).success
    ).toBe(false);

    expect(MAX_CHAT_PHOTO_LEN).toBe(260_000);
    expect(MAX_CHAT_AUDIO_LEN).toBe(260_000);
    expect(
      chatMessageInputSchema.safeParse({
        type: "audio",
        content: "Tin nhắn thoại",
        audioUrl: `data:audio/webm;base64,${"C".repeat(260_001)}`,
        audioDurationSec: 12,
      }).success
    ).toBe(false);
    expect(
      chatMessageInputSchema.safeParse({
        type: "audio",
        content: "Tin nhắn thoại",
        audioUrl: "data:audio/webm;base64,abc",
        audioDurationSec: 301,
      }).success
    ).toBe(false);
  });

  it("enforces handbook secret filtering and neutral empty handbook", () => {
    const visible = filterVisiblePartnerNotes(
      [
        {
          id: "n1",
          authorId: "u2",
          category: "gift_idea",
          title: "Quà sinh nhật",
          content: "Áo len",
          isSecret: true,
          date: "13/12",
          createdAtMs: 1,
        },
        {
          id: "n2",
          authorId: "u1",
          category: "other",
          title: "Của mình",
          content: "Tự xem",
          isSecret: true,
          date: "13/12",
          createdAtMs: 2,
        },
      ],
      "u1"
    );
    expect(visible.map((n) => n.id)).toEqual(["n2"]);
  });

  it("computes consistent cross-device expense balance with equal and treat splitModes", () => {
    expect(EXPENSE_SPLIT_MODES).toEqual(["equal", "treat"]);
    const items: FirestoreExpense[] = [
      {
        id: "e1",
        createdBy: "u1",
        title: "Cơm trưa",
        amount: 200_000,
        category: "food",
        paidBy: "u1",
        paidByLabel: "Lan",
        splitMode: "equal",
        settled: false,
        spentDate: "2026-12-13",
        createdAtMs: 1,
      },
      {
        id: "e2",
        createdBy: "u2",
        title: "Mời trà sữa",
        amount: 120_000,
        category: "food",
        paidBy: "u2",
        paidByLabel: "Minh",
        splitMode: "treat",
        settled: false,
        spentDate: "2026-12-13",
        createdAtMs: 2,
      },
    ];

    const fromU1 = computeExpenseSummary(items, "u1", "Minh");
    const fromU2 = computeExpenseSummary(items, "u2", "Lan");
    expect(fromU1.netOwedToMe).toBe(100_000);
    expect(fromU2.netOwedToMe).toBe(-100_000);
  });

  it("hashes 4-digit PIN with PBKDF2 and locks out 30s after 5 wrong attempts", async () => {
    const record = await createPinRecord("2508");
    expect(await verifyPin("2508", record)).toBe(true);
    expect(await verifyPin("0000", record)).toBe(false);

    const start = 1_765_600_000_000;
    expect(MAX_PIN_ATTEMPTS).toBe(5);
    expect(PIN_LOCKOUT_MS).toBe(30_000);
    for (let i = 0; i < 4; i += 1) {
      recordPinFailure(start + i * 100);
      expect(getPinLockoutState(start + i * 100).isLocked).toBe(false);
    }
    recordPinFailure(start + 500);
    const locked = getPinLockoutState(start + 10_500);
    expect(locked.isLocked).toBe(true);
    expect(locked.remainingSec).toBe(20);
    expect(getPinLockoutState(start + 31_000).isLocked).toBe(false);
    resetPinFailures();
    expect(getPinLockoutState(start + 1000).failedAttempts).toBe(0);
  });

  it("computes unpair/archive ms timings and filters export payload", () => {
    const now = new Date("2026-12-13T10:00:00.000Z");
    const unpair = computeUnpairTiming(now);
    expect(unpair.unpairEffectiveAtMs).toBe(now.getTime() + 7 * 86_400_000);
    expect(isUnpairDue("unpair_pending", unpair.unpairEffectiveAtMs, now.getTime() + 7 * 86_400_000)).toBe(true);
    expect(isUnpairDue("unpair_pending", unpair.unpairEffectiveAtMs, now.getTime() + 6 * 86_400_000)).toBe(false);

    const archive = computeArchiveTiming(now);
    expect(archive.archiveExpiresAtMs).toBe(now.getTime() + 30 * 86_400_000);

    const exported = buildCoupleExportPayload({
      viewerUid: "u1",
      mode: "cloud",
      couple: {
        id: "c1",
        status: "archived",
        anniversaryDate: "2025-01-01",
        unpairEffectiveAt: null,
        archiveExpiresAt: archive.archiveExpiresAt,
      },
      handbooks: { mine: null, partner: null },
      partnerNotes: [
        {
          id: "n1",
          authorId: "u2",
          category: "other",
          title: "Ẩn",
          content: "Bí mật đối phương",
          isSecret: true,
          date: "13/12",
          createdAtMs: 1,
        },
      ],
      memories: [],
      visitedPlaces: [],
      messages: [],
      datePlans: [],
      bucketList: [],
      milestones: [],
      expenses: [],
    });
    expect(exported.partnerNotes).toEqual([]);
  });

  it("enforces active couple both-partner daily streak and 1-day-miss monthly restore", () => {
    const state: CoupleStreakState = {
      streakDays: 5,
      bestStreak: 5,
      lastActiveDate: "2026-12-12",
      myInteractedDate: null,
      partnerInteractedDate: null,
      restoreUsedMonth: null,
    };

    const today = new Date(2026, 11, 13, 12, 0, 0);
    const afterU1 = applyCoupleStreakActivity(state, "me", true, today);
    expect(afterU1.streakDays).toBe(5);
    expect(afterU1.myInteractedDate).toBe("2026-12-13");

    const afterBoth = applyCoupleStreakActivity(afterU1, "partner", true, today);
    expect(afterBoth.streakDays).toBe(6);
    expect(afterBoth.lastActiveDate).toBe("2026-12-13");

    const soloNext = applyCoupleStreakActivity(state, "me", false, today);
    expect(soloNext.streakDays).toBe(6);

    // Missed exactly yesterday (lastActiveDate = 2026-12-11, today = 2026-12-13 -> gap = 2)
    expect(getDaysBetweenKeys("2026-12-11", "2026-12-13")).toBe(2);
    const missedYesterday: CoupleStreakState = {
      streakDays: 10,
      bestStreak: 10,
      lastActiveDate: "2026-12-11",
      myInteractedDate: null,
      partnerInteractedDate: null,
      restoreUsedMonth: null,
    };
    expect(canRestoreStreak(missedYesterday, today)).toBe(true);
    const restored = applyStreakRestore(missedYesterday, today);
    expect(restored.restoreUsedMonth).toBe("2026-12");
    expect(canRestoreStreak(restored, today)).toBe(false);

    // Missed 2+ days -> cannot restore
    expect(
      canRestoreStreak({ ...missedYesterday, lastActiveDate: "2026-12-10" }, today)
    ).toBe(false);
  });

  it("generates weather fallback without Open-Meteo jargon and custom city date templates", () => {
    expect(
      classifyWeatherDay({
        weatherCode: 65,
        tempMaxC: 24,
        tempMinC: 20,
        rainProbPct: 85,
        windKmh: 20,
      }).verdict
    ).toBe("bad");

    const unavailable = buildUnavailableWeatherForecast("Sa Pa", "2026-12-30", "Chưa có dữ liệu");
    expect(unavailable.advice).not.toMatch(/Open-Meteo/i);
    expect(unavailable.summary).not.toMatch(/Open-Meteo/i);

    const customSuggestions = generateDateSuggestions({
      cityId: "Sa Pa",
      timeOfDay: "evening",
      mood: "chill",
      weatherVerdict: "good",
      handbook: {
        allergies: ["hải sản"],
        dislikes: [],
        favoriteFoods: ["lẩu cá hồi"],
        favoriteDrinks: ["trà gừng"],
        hobbies: ["ngắm cảnh"],
      },
    });
    expect(customSuggestions.length).toBeGreaterThan(0);
    expect(customSuggestions[0]!.cityLabel).toBe("Sa Pa");
    expect(customSuggestions[0]!.itinerary[0]!.place).not.toMatch(/Hồ Tây|Trúc Bạch/);
    expect(buildDatePlanIcs({ title: "Hẹn Sa Pa", date: "2026-12-20" })).toContain("BEGIN:VCALENDAR");
    expect(calculateLoveDays("2026-12-01", new Date(2026, 11, 13)).daysTogether).toBe(13);
  });

  it("uses 4 new Visual World themes, 8-char invite codes, and isolated preview store", () => {
    expect(THEME_IDS).toEqual(["celadon", "oatmilk", "indigo", "midnight"]);
    expect(DEFAULT_THEME_ID).toBe("celadon");
    expect(spaceBackgroundConfigSchema.safeParse({ preset: "petal", customPhotoDataUrl: null, tintOpacity: 65 }).success).toBe(true);

    const code = generateInviteCode();
    expect(code).toHaveLength(INVITE_CODE_LENGTH);
    expect(normalizeInviteCode(` ${code.toLowerCase()} `)).toBe(code);

    expect(PREVIEW_SPACE_LABEL).toBe("Bạn đang xem thử dữ liệu mẫu");
    const initial = loadPreviewExpenses();
    expect(initial.length).toBeGreaterThan(0);
    savePreviewExpenses([]);
    expect(loadPreviewExpenses()).toEqual([]);

    const previewSource = fs.readFileSync(
      path.join(process.cwd(), "src/lib/preview/store.ts"),
      "utf8"
    );
    expect(previewSource).not.toMatch(/from\s+["']firebase/);
    expect(previewSource).not.toMatch(/@\/lib\/firebase/);
  });
});
