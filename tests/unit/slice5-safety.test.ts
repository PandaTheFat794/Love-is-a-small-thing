import { describe, expect, it } from "vitest";
import type { FirestoreMemory } from "@/lib/domain/memories";
import type { PartnerNote } from "@/lib/domain/handbook";
import {
  ARCHIVE_RETENTION_DAYS,
  UNPAIR_COOLDOWN_DAYS,
  buildCoupleExportPayload,
  computeArchiveTiming,
  computeUnpairTiming,
  getRemainingDays,
  isConfirmPhraseMatch,
  isCoupleReadOnly,
  isUnpairDue,
  mapDeleteAccountError,
} from "@/lib/domain/safety";

describe("Slice 5: Unpair cool-down, read-only archive, privacy-safe export & deletion", () => {
  it("computes 7-day unpair and 30-day archive ISO timestamps + remaining days", () => {
    const now = new Date("2026-12-03T00:00:00.000Z");
    const unpairIso = computeUnpairTiming(now).unpairEffectiveAt;
    const archiveIso = computeArchiveTiming(now).archiveExpiresAt;

    expect(getRemainingDays(unpairIso, now)).toBe(UNPAIR_COOLDOWN_DAYS);
    expect(getRemainingDays(archiveIso, now)).toBe(ARCHIVE_RETENTION_DAYS);

    const afterThreeDays = new Date("2026-12-06T01:00:00.000Z");
    expect(getRemainingDays(unpairIso, afterThreeDays)).toBe(4);
    expect(getRemainingDays(unpairIso, new Date("2026-12-11T00:00:00.000Z"))).toBe(
      0
    );
    expect(getRemainingDays(null, now)).toBe(0);
  });

  it("evaluates unpair due deadline and archived read-only state", () => {
    const now = new Date("2026-12-10T00:00:00.000Z");
    expect(isUnpairDue("active", "2026-12-09T00:00:00.000Z", now)).toBe(false);
    expect(isUnpairDue("unpair_pending", "2026-12-12T00:00:00.000Z", now)).toBe(
      false
    );
    expect(isUnpairDue("unpair_pending", "2026-12-10T00:00:00.000Z", now)).toBe(
      true
    );

    expect(isCoupleReadOnly("active")).toBe(false);
    expect(isCoupleReadOnly("unpair_pending")).toBe(false);
    expect(isCoupleReadOnly("archived")).toBe(true);
  });

  it("validates Vietnamese confirmation phrases case-insensitively", () => {
    expect(isConfirmPhraseMatch("  tách   không gian ", "TÁCH KHÔNG GIAN")).toBe(
      true
    );
    expect(isConfirmPhraseMatch("TÁCH", "TÁCH KHÔNG GIAN")).toBe(false);
    expect(isConfirmPhraseMatch("xóa tài khoản", "XÓA TÀI KHOẢN")).toBe(true);
  });

  it("strips partner secret notes and private memories from JSON export payload", () => {
    const notes: PartnerNote[] = [
      {
        id: "n-1",
        authorId: "partner-uid",
        category: "gift_idea",
        title: "Quà sinh nhật bí mật",
        content: "Không được lộ",
        isSecret: true,
        date: "03/12",
        createdAtMs: 100,
      },
      {
        id: "n-2",
        authorId: "partner-uid",
        category: "small_habit",
        title: "Ngủ sớm trước 23h",
        content: "Nhắc nhẹ",
        isSecret: false,
        date: "03/12",
        createdAtMs: 101,
      },
      {
        id: "n-3",
        authorId: "me-uid",
        category: "gift_idea",
        title: "Ý tưởng của tôi",
        content: "Chỉ tôi thấy",
        isSecret: true,
        date: "03/12",
        createdAtMs: 102,
      },
    ];

    const memories: FirestoreMemory[] = [
      {
        id: "m-1",
        authorId: "partner-uid",
        authorName: "Minh Anh",
        authorAvatar: "/avatar.jpg",
        date: "03/12",
        title: "Nhật ký riêng của người ấy",
        content: "Ẩn",
        location: "Nhà",
        images: ["/img.jpg"],
        image: "/img.jpg",
        isPrivate: true,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 200,
      },
      {
        id: "m-2",
        authorId: "me-uid",
        authorName: "Bạn",
        authorAvatar: "/avatar.jpg",
        date: "03/12",
        title: "Đi dạo Hồ Tây",
        content: "Hoàng hôn đẹp",
        location: "Hồ Tây",
        images: ["/img.jpg"],
        image: "/img.jpg",
        isPrivate: false,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 201,
      },
    ];

    const payload = buildCoupleExportPayload({
      viewerUid: "me-uid",
      mode: "cloud",
      couple: {
        id: "c-1",
        status: "archived",
        anniversaryDate: "2026-01-18",
        unpairEffectiveAt: "2026-12-01T00:00:00.000Z",
        archiveExpiresAt: "2026-12-31T00:00:00.000Z",
      },
      handbooks: { mine: null, partner: null },
      partnerNotes: notes,
      memories,
      visitedPlaces: [],
      messages: [],
      datePlans: [],
      bucketList: [],
      milestones: [],
      exportedAt: "2026-12-03T10:00:00.000Z",
    });

    expect(payload.partnerNotes.map((n) => n.id)).toEqual(["n-2", "n-3"]);
    expect(payload.memories.map((m) => m.id)).toEqual(["m-2"]);
  });

  it("maps Firebase requires-recent-login error to Vietnamese guidance", () => {
    expect(mapDeleteAccountError("auth/requires-recent-login")).toContain(
      "đăng xuất rồi đăng nhập lại"
    );
  });
});
