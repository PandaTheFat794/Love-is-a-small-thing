import { describe, expect, it } from "vitest";
import {
  chatMessageInputSchema,
  countMissYouToday,
  type FirestoreChatMessage,
} from "@/lib/firebase/chat";
import {
  aggregateReactions,
  canInteractWithMemory,
  filterVisibleMemories,
  memoryInputSchema,
  visitedPlaceInputSchema,
  type FirestoreMemory,
} from "@/lib/firebase/memories";

describe("Slice 3: Memories visibility, reactions, & schema validation", () => {
  const sampleMemories: FirestoreMemory[] = [
    {
      id: "m-public",
      authorId: "user-a",
      authorName: "An",
      authorAvatar: "/images/demo/avatar-mine.jpg",
      date: "02/12",
      title: "Hoàng hôn",
      content: "Ven hồ",
      location: "Hồ Tây",
      images: ["/images/demo/hero-sunset.jpg"],
      image: "/images/demo/hero-sunset.jpg",
      isPrivate: false,
      reactionsByUser: { "user-a": "❤️", "user-b": "❤️" },
      comments: [],
      createdAtMs: 100,
    },
    {
      id: "m-private-a",
      authorId: "user-a",
      authorName: "An",
      authorAvatar: "/images/demo/avatar-mine.jpg",
      date: "02/12",
      title: "Suy nghĩ riêng",
      content: "Chỉ mình A đọc",
      location: "Nhà",
      images: ["/images/demo/rainy-evening.jpg"],
      image: "/images/demo/rainy-evening.jpg",
      isPrivate: true,
      reactionsByUser: {},
      comments: [],
      createdAtMs: 90,
    },
  ];

  it("hides private memories from partner while showing them to author", () => {
    expect(filterVisibleMemories(sampleMemories, "user-a")).toHaveLength(2);
    const visibleToB = filterVisibleMemories(sampleMemories, "user-b");
    expect(visibleToB.map((m) => m.id)).toEqual(["m-public"]);
  });

  it("disallows reactions/comments on private memories and aggregates emoji counts", () => {
    expect(canInteractWithMemory(sampleMemories[0]!)).toBe(true);
    expect(canInteractWithMemory(sampleMemories[1]!)).toBe(false);
    expect(aggregateReactions({ a: "❤️", b: "❤️", c: "🔥" })).toEqual({
      "❤️": 2,
      "🔥": 1,
    });
  });

  it("validates memory and visited place payloads including photo size bounds", () => {
    expect(
      memoryInputSchema.safeParse({
        title: "Cà phê sáng",
        content: "Quán quen",
        location: "Hà Nội",
        images: ["/images/demo/coffee-date.jpg"],
        isPrivate: false,
      }).success
    ).toBe(true);

    expect(
      memoryInputSchema.safeParse({
        title: "Ảnh quá nặng",
        content: "",
        location: "",
        images: ["x".repeat(220_005)],
        isPrivate: false,
      }).success
    ).toBe(false);

    expect(
      visitedPlaceInputSchema.safeParse({
        name: "Tiệm sách",
        category: "outing",
        address: "Đinh Lễ",
        lat: 21.028,
        lng: 105.854,
        photo: "/images/demo/coffee-date.jpg",
        rating: 5,
        note: "Yên tĩnh",
        mapsQuery: "Đinh Lễ, Hà Nội",
      }).success
    ).toBe(true);
  });
});

describe("Slice 3: Couple chat validation & daily miss-you counter", () => {
  it("validates chat message inputs and counts today's miss-you pulses", () => {
    expect(
      chatMessageInputSchema.safeParse({
        type: "text",
        content: "   ",
      }).success
    ).toBe(false);

    expect(
      chatMessageInputSchema.safeParse({
        type: "miss_you",
        content: "Đang nhớ bạn",
      }).success
    ).toBe(true);

    expect(
      chatMessageInputSchema.safeParse({
        type: "audio",
        content: "Tin nhắn thoại · 0:05",
        audioUrl: "data:audio/webm;base64,AAAA",
        audioDurationSec: 5,
      }).success
    ).toBe(true);

    const now = new Date("2026-12-03T14:00:00");
    const yesterday = new Date("2026-12-02T22:00:00").getTime();
    const msgs: FirestoreChatMessage[] = [
      {
        id: "1",
        senderId: "me",
        senderName: "An",
        type: "miss_you",
        content: "Nhớ bạn",
        timeLabel: "09:00",
        createdAtMs: now.getTime() - 60_000,
      },
      {
        id: "2",
        senderId: "partner",
        senderName: "Bình",
        type: "miss_you",
        content: "Nhớ bạn",
        timeLabel: "09:05",
        createdAtMs: now.getTime() - 30_000,
      },
      {
        id: "3",
        senderId: "me",
        senderName: "An",
        type: "miss_you",
        content: "Nhớ bạn",
        timeLabel: "22:00",
        createdAtMs: yesterday,
      },
    ];

    expect(countMissYouToday(msgs, "me", now.getTime())).toBe(1);
  });
});
