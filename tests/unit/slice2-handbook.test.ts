import { describe, expect, it } from "vitest";
import {
  canEditHandbook,
  canEditPartnerNote,
  createEmptyHandbook,
  filterVisiblePartnerNotes,
  handbookProfileSchema,
  partnerNoteInputSchema,
  type PartnerNote,
} from "@/lib/firebase/handbook";

describe("Slice 2: Handbook visibility & schema validation", () => {
  const sampleNotes: PartnerNote[] = [
    {
      id: "n-secret-a",
      authorId: "user-a",
      category: "gift_idea",
      title: "Nhẫn bạc sinh nhật",
      content: "Đo cỡ ngón áp út 10",
      isSecret: true,
      date: "02/12",
      createdAtMs: 100,
    },
    {
      id: "n-shared-a",
      authorId: "user-a",
      category: "food_drink",
      title: "Quán mì lạnh",
      content: "Không ăn hành lá",
      isSecret: false,
      date: "01/12",
      createdAtMs: 90,
    },
    {
      id: "n-secret-b",
      authorId: "user-b",
      category: "small_habit",
      title: "Bí mật riêng của B",
      content: "Không hiển thị với A",
      isSecret: true,
      date: "01/12",
      createdAtMs: 80,
    },
  ];

  it("strictly isolates secret partner notes from partner while keeping own secret notes visible", () => {
    const visibleToA = filterVisiblePartnerNotes(sampleNotes, "user-a");
    expect(visibleToA.map((n) => n.id)).toEqual(["n-secret-a", "n-shared-a"]);

    const visibleToB = filterVisiblePartnerNotes(sampleNotes, "user-b");
    expect(visibleToB.map((n) => n.id)).toEqual(["n-shared-a", "n-secret-b"]);
  });

  it("allows only note author to edit/delete note and owner to edit own handbook", () => {
    expect(canEditPartnerNote(sampleNotes[0]!, "user-a")).toBe(true);
    expect(canEditPartnerNote(sampleNotes[0]!, "user-b")).toBe(false);

    expect(canEditHandbook("user-a", "user-a")).toBe(true);
    expect(canEditHandbook("user-a", "user-b")).toBe(false);
  });

  it("validates handbook profile and rejects oversized avatars or empty titles", () => {
    const profile = createEmptyHandbook("Minh Quân", "Gấu");
    profile.height = "175 cm";
    profile.weight = "68 kg";
    profile.customFields = [{ label: "Hoa thích", value: "Hướng dương" }];

    expect(handbookProfileSchema.safeParse(profile).success).toBe(true);

    const oversized = { ...profile, avatarDataUrl: "x".repeat(180_005) };
    expect(handbookProfileSchema.safeParse(oversized).success).toBe(false);

    expect(
      partnerNoteInputSchema.safeParse({
        category: "gift_idea",
        title: "   ",
        content: "Nội dung",
        isSecret: true,
      }).success
    ).toBe(false);
  });
});
