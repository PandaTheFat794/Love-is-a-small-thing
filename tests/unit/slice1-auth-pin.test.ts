import { beforeEach, describe, expect, it } from "vitest";
import {
  checkJoinRateLimitSync as checkJoinRateLimit,
  generateInviteCode,
  getInviteExpiryIso,
  mapJoinCoupleError,
  normalizeInviteCode,
  resetJoinRateLimitForTests,
} from "@/lib/couples/invite";
import {
  createPinRecord,
  isValidPinFormat,
  verifyPin,
} from "@/lib/security/pin-lock";

describe("Slice 1: Invite pairing helpers", () => {
  beforeEach(() => {
    resetJoinRateLimitForTests();
  });

  it("generates unambiguous 8-character uppercase invite codes", () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(code).toHaveLength(8);
  });

  it("normalizes valid invite codes and rejects invalid ones", () => {
    expect(normalizeInviteCode(" k7m4p9xq ")).toBe("K7M4P9XQ");
    expect(normalizeInviteCode("1234567")).toBeNull();
    expect(normalizeInviteCode("AB$12345")).toBeNull();
  });

  it("sets invite expiry 72 hours ahead", () => {
    const base = new Date("2026-12-02T10:00:00.000Z");
    expect(getInviteExpiryIso(base)).toBe("2026-12-05T10:00:00.000Z");
  });

  it("maps SQL RPC pairing errors to clean Vietnamese messages and HTTP codes", () => {
    expect(mapJoinCoupleError("INVITE_NOT_FOUND_OR_EXPIRED")).toMatchObject({
      code: "INVITE_NOT_FOUND_OR_EXPIRED",
      status: 404,
    });
    expect(mapJoinCoupleError("COUPLE_FULL")).toMatchObject({
      code: "COUPLE_FULL",
      status: 409,
    });
    expect(mapJoinCoupleError("ALREADY_IN_THIS_COUPLE")).toMatchObject({
      code: "ALREADY_IN_THIS_COUPLE",
      status: 400,
    });
    expect(mapJoinCoupleError("USER_ALREADY_PAIRED")).toMatchObject({
      code: "USER_ALREADY_PAIRED",
      status: 409,
    });
  });

  it("enforces sliding-window rate limits on join attempts", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < 5; i += 1) {
      expect(
        checkJoinRateLimit("user-1", { maxAttempts: 5, windowMs: 60_000, nowMs: now + i })
          .allowed
      ).toBe(true);
    }
    const blocked = checkJoinRateLimit("user-1", {
      maxAttempts: 5,
      windowMs: 60_000,
      nowMs: now + 1000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    const afterWindow = checkJoinRateLimit("user-1", {
      maxAttempts: 5,
      windowMs: 60_000,
      nowMs: now + 61_000,
    });
    expect(afterWindow.allowed).toBe(true);
  });
});

describe("Slice 1: Local 4-digit PIN hashing & verification", () => {
  it("validates 4-digit PIN format strictly", () => {
    expect(isValidPinFormat("1234")).toBe(true);
    expect(isValidPinFormat("0000")).toBe(true);
    expect(isValidPinFormat("123")).toBe(false);
    expect(isValidPinFormat("12a4")).toBe(false);
  });

  it("hashes PIN with salt and verifies correct vs wrong PIN", async () => {
    const record = await createPinRecord("2580");
    expect(record.enabled).toBe(true);
    expect(record.hash).not.toContain("2580");
    expect(await verifyPin("2580", record)).toBe(true);
    expect(await verifyPin("0000", record)).toBe(false);
  });
});
