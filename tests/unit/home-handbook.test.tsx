import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyHandbook, type HandbookProfile, type PartnerNote } from "@/lib/domain/handbook";

const mockSpaceState = {
  mode: "cloud" as "loading" | "preview" | "cloud",
  authUser: { uid: "u1", displayName: "Lan" },
  space: {
    uid: "u1",
    displayName: "Lan",
    nickname: "",
    coupleId: "c1",
    coupleStatus: "active" as "solo" | "active" | "unpair_pending" | "archived",
    memberIds: ["u1", "u2"],
    inviteCode: null,
    inviteExpiresAt: null,
    anniversaryDate: null as string | null,
    unpairRequestedBy: null,
    unpairEffectiveAt: null,
    unpairEffectiveAtMs: null,
    archiveExpiresAt: null,
    archiveExpiresAtMs: null,
    pendingMergeFromCoupleId: null,
  },
  coupleStatus: "active" as "solo" | "active" | "unpair_pending" | "archived",
  viewerProfile: { uid: "u1", displayName: "Lan", isPreview: false },
  partnerName: "Người ấy",
  themeId: "celadon" as const,
  setThemeId: vi.fn(),
  backgroundConfig: { preset: "petal" as const, tintOpacity: 0.7 },
  updateBackgroundConfig: vi.fn(async () => undefined),
  pendingMergeError: null,
  retryPendingMerge: vi.fn(async () => undefined),
  spaceError: null,
  refreshSpace: vi.fn(async () => undefined),
  signOutUser: vi.fn(async () => undefined),
};

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/providers/space-provider", () => ({
  useSpace: () => mockSpaceState,
}));

const mockLoadCoupleHeroSettings = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockUpdateCoupleHeroSettings = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockLoadDatePlans = vi.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockLoadMilestones = vi.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockLoadExpenses = vi.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockLoadVisibleMemories = vi.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockLoadVisiblePartnerNotes = vi.fn<(...args: unknown[]) => Promise<PartnerNote[]>>();
const mockLoadCoupleHandbooks = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockSaveMyHandbook = vi.fn<(...args: unknown[]) => Promise<HandbookProfile>>(
  async (_c, _u, p) => p as HandbookProfile
);
const mockCreatePartnerNote = vi.fn<(...args: unknown[]) => Promise<PartnerNote>>();
const mockUpdatePartnerNote = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockDeletePartnerNote = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockSendCoupleMessage = vi.fn<(...args: unknown[]) => Promise<{ id: string }>>(async () => ({ id: "m-new" }));
const mockRecordCloudStreakActivity = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockSaveMyDailyMood = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockSaveMyDailyStory = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockClearMyDailyStory = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockCompressImage = vi.fn<(...args: unknown[]) => Promise<string>>(
  async () => "data:image/webp;base64,U1RPUlk="
);
const mockSubscribeCoupleMoods = vi.fn<(...args: unknown[]) => () => void>(
  (_c, _u, cb) => {
    (cb as (r: { mine: null; partner: null }) => void)({ mine: null, partner: null });
    return () => {};
  }
);
const mockSubscribeCoupleStreak = vi.fn<(...args: unknown[]) => () => void>(
  (_c, _u, cb) => {
    (cb as (s: unknown) => void)({
      streakDays: 0,
      bestStreak: 0,
      lastActiveDate: "2026-12-13",
      myInteractedDate: null,
      partnerInteractedDate: null,
      restoreUsedMonth: null,
    });
    return () => {};
  }
);

vi.mock("@/lib/firebase/dates", () => ({
  loadCoupleHeroSettings: (...args: unknown[]) => mockLoadCoupleHeroSettings(...args),
  updateCoupleHeroSettings: (...args: unknown[]) => mockUpdateCoupleHeroSettings(...args),
  loadDatePlans: (...args: unknown[]) => mockLoadDatePlans(...args),
  loadMilestones: (...args: unknown[]) => mockLoadMilestones(...args),
}));

vi.mock("@/lib/firebase/expenses", () => ({
  loadExpenses: (...args: unknown[]) => mockLoadExpenses(...args),
}));

vi.mock("@/lib/firebase/memories", () => ({
  loadVisibleMemories: (...args: unknown[]) => mockLoadVisibleMemories(...args),
}));

vi.mock("@/lib/firebase/handbook", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/handbook")>();
  return {
    ...actual,
    loadCoupleHandbooks: (...args: unknown[]) => mockLoadCoupleHandbooks(...args),
    saveMyHandbook: (...args: unknown[]) => mockSaveMyHandbook(...args),
    loadVisiblePartnerNotes: (...args: unknown[]) => mockLoadVisiblePartnerNotes(...args),
    createPartnerNote: (...args: unknown[]) => mockCreatePartnerNote(...args),
    updatePartnerNote: (...args: unknown[]) => mockUpdatePartnerNote(...args),
    deletePartnerNote: (...args: unknown[]) => mockDeletePartnerNote(...args),
  };
});

vi.mock("@/lib/firebase/chat", () => ({
  sendCoupleMessage: (...args: unknown[]) => mockSendCoupleMessage(...args),
}));

vi.mock("@/lib/domain/media", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/domain/media")>();
  return {
    ...actual,
    compressImageFileToDataUrl: (...args: unknown[]) => mockCompressImage(...args),
  };
});

vi.mock("@/lib/firebase/space-sync", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/space-sync")>();
  return {
    ...actual,
    recordCloudStreakActivity: (...args: unknown[]) => mockRecordCloudStreakActivity(...args),
    restoreCloudBrokenStreak: vi.fn(async () => undefined),
    saveMyDailyMood: (...args: unknown[]) => mockSaveMyDailyMood(...args),
    saveMyDailyStory: (...args: unknown[]) => mockSaveMyDailyStory(...args),
    clearMyDailyStory: (...args: unknown[]) => mockClearMyDailyStory(...args),
    subscribeCoupleMoods: (...args: unknown[]) => mockSubscribeCoupleMoods(...args),
    subscribeCoupleStreak: (...args: unknown[]) => mockSubscribeCoupleStreak(...args),
  };
});

import { HomeWorkspace } from "@/components/home/home-workspace";
import { HandbookWorkspace } from "@/components/handbook/handbook-workspace";

describe("Task 4: HomeWorkspace & HandbookWorkspace", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(
      "smallthing_v2_preview_mine",
      JSON.stringify({ name: "Minh Anh" })
    );
    window.localStorage.setItem("smallthing_v2_preview_anniversary", "2026-01-30");
    window.localStorage.setItem(
      "smallthing_v2_preview_cover",
      "/images/demo/hero-sunset.jpg"
    );

    mockSpaceState.mode = "cloud";
    mockSpaceState.coupleStatus = "active";
    mockSpaceState.space.coupleStatus = "active";

    mockLoadCoupleHeroSettings.mockReset();
    mockUpdateCoupleHeroSettings.mockClear();
    mockLoadDatePlans.mockReset();
    mockLoadMilestones.mockReset();
    mockLoadExpenses.mockReset();
    mockLoadVisibleMemories.mockReset();
    mockLoadVisiblePartnerNotes.mockReset();
    mockLoadCoupleHandbooks.mockReset();
    mockSendCoupleMessage.mockClear();
    mockRecordCloudStreakActivity.mockClear();
    mockSaveMyDailyStory.mockClear();
    mockClearMyDailyStory.mockClear();
    mockCompressImage.mockClear();
    mockUpdatePartnerNote.mockClear();

    mockLoadCoupleHeroSettings.mockResolvedValue({
      coupleName: "Bạn & Người ấy",
      anniversaryDate: null,
      coverDataUrl: null,
    });
    mockLoadDatePlans.mockResolvedValue([]);
    mockLoadMilestones.mockResolvedValue([]);
    mockLoadExpenses.mockResolvedValue([]);
    mockLoadVisibleMemories.mockResolvedValue([]);
    mockLoadVisiblePartnerNotes.mockResolvedValue([]);
    mockLoadCoupleHandbooks.mockResolvedValue({
      coupleStatus: "active",
      partnerUid: "u2",
      mine: createEmptyHandbook("Lan"),
      partner: createEmptyHandbook("Huy"),
    });
  });

  it("never leaks preview demo data into empty Cloud mode on Home and Handbook", async () => {
    const { container: homeContainer, unmount: unmountHome } = render(<HomeWorkspace />);

    await waitFor(() => {
      expect(mockLoadCoupleHeroSettings).toHaveBeenCalledWith("c1");
    });

    expect(homeContainer.textContent).not.toContain("Minh Anh");
    expect(homeContainer.textContent).not.toContain("318 ngày");
    expect(homeContainer.innerHTML).not.toContain("/images/demo/");
    expect(screen.getByText(/Chọn ngày bắt đầu yêu/i)).toBeInTheDocument();
    unmountHome();

    const { container: hbContainer } = render(<HandbookWorkspace />);

    await waitFor(() => {
      expect(mockLoadCoupleHandbooks).toHaveBeenCalled();
    });

    expect(hbContainer.textContent).not.toContain("Minh Anh");
    expect(hbContainer.textContent).not.toContain("318 ngày");
    expect(hbContainer.innerHTML).not.toContain("/images/demo/");
    expect(screen.getByText(/Chưa có ghi chú nào/i)).toBeInTheDocument();
  });

  it("handles inline anniversary cover save, miss-you pulse + streak, and Firestore retry on Home", async () => {
    mockLoadCoupleHeroSettings.mockRejectedValueOnce(new Error("Mạng gián đoạn"));

    render(<HomeWorkspace />);

    const retryBtn = await screen.findByRole("button", { name: /Thử lại/i });
    expect(screen.getByRole("alert")).toHaveTextContent("Mạng gián đoạn");

    mockLoadCoupleHeroSettings.mockResolvedValue({
      coupleName: "Lan & Huy",
      anniversaryDate: "2026-01-01",
      coverDataUrl: null,
    });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Tùy chỉnh ảnh bìa và ngày yêu/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Tùy chỉnh ảnh bìa và ngày yêu/i }));
    const dialog = screen.getByRole("dialog", { name: "Tùy chỉnh trang bìa" });
    expect(dialog).toBeInTheDocument();

    const dateInput = screen.getByLabelText(/Ngày bắt đầu yêu/i);
    fireEvent.change(dateInput, { target: { value: "2025-11-20" } });
    fireEvent.click(screen.getByRole("button", { name: /Lưu trang bìa/i }));

    await waitFor(() => {
      expect(mockUpdateCoupleHeroSettings).toHaveBeenCalledWith(
        "c1",
        expect.objectContaining({ anniversaryDate: "2025-11-20" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Đang nhớ bạn/i }));
    await waitFor(() => {
      expect(mockSendCoupleMessage).toHaveBeenCalledWith(
        "c1",
        "u1",
        "Lan",
        expect.objectContaining({ type: "miss_you" })
      );
      expect(mockRecordCloudStreakActivity).toHaveBeenCalledWith("c1", "u1");
    });
  });

  it("uploads and compresses photo in 24h story composer on Home", async () => {
    render(<HomeWorkspace />);

    const openStoryBtn = await screen.findByRole("button", { name: "Đăng tin 24h" });
    fireEvent.click(openStoryBtn);

    const dialog = screen.getByRole("dialog", { name: "Đăng tin 24h" });
    fireEvent.change(dialog.querySelector("#daily-story-text")!, {
      target: { value: "Cà phê sáng nay!" },
    });

    const fileInput = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    const fakeFile = new File(["img"], "morning.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(mockCompressImage).toHaveBeenCalledTimes(1);
      expect(
        screen.getByAltText("Ảnh xem trước cho tin 24h")
      ).toHaveAttribute("src", "data:image/webp;base64,U1RPUlk=");
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Đăng tin (hiển thị 24h)" })
    );

    await waitFor(() => {
      expect(mockSaveMyDailyStory).toHaveBeenCalledWith("c1", "u1", "Lan", {
        text: "Cà phê sáng nay!",
        photoUrl: "data:image/webp;base64,U1RPUlk=",
      });
      expect(mockRecordCloudStreakActivity).toHaveBeenCalledWith("c1", "u1");
    });
  });

  it("supports 1-tap copy, full-border allergy alert, secret toggle, and archived lock on Handbook", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const partnerProfile: HandbookProfile = {
      ...createEmptyHandbook("Huy"),
      allergies: "Hải sản có vỏ",
      addresses: [
        {
          id: "a1",
          label: "Nhà riêng",
          fullAddress: "12 Lý Thường Kiệt, Hà Nội",
          note: "",
        },
      ],
    };
    const notes: PartnerNote[] = [
      {
        id: "n1",
        authorId: "u1",
        category: "gift_idea",
        title: "Sách ảnh",
        content: "Thích bản bìa cứng",
        isSecret: true,
        date: "13/12",
        createdAtMs: 1000,
      },
    ];

    mockLoadCoupleHandbooks.mockResolvedValue({
      coupleStatus: "active",
      partnerUid: "u2",
      mine: createEmptyHandbook("Lan"),
      partner: partnerProfile,
    });
    mockLoadVisiblePartnerNotes.mockResolvedValue(notes);

    const { rerender } = render(<HandbookWorkspace />);

    await waitFor(() => {
      expect(screen.getByText(/Hải sản có vỏ/)).toBeInTheDocument();
    });

    const allergyEl = screen.getByText(/Hải sản có vỏ/).closest("[data-testid='allergy-alert']");
    expect(allergyEl).not.toBeNull();
    expect(allergyEl?.className).not.toContain("border-l-4");

    fireEvent.click(screen.getByRole("button", { name: /Sao chép địa chỉ/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("12 Lý Thường Kiệt, Hà Nội");
      expect(screen.getByText("Đã sao chép")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Đổi chế độ riêng tư/i }));
    await waitFor(() => {
      expect(mockUpdatePartnerNote).toHaveBeenCalledWith("c1", "n1", { isSecret: false });
    });

    mockSpaceState.coupleStatus = "archived";
    mockSpaceState.space.coupleStatus = "archived";
    rerender(<HandbookWorkspace />);

    expect(screen.getByRole("button", { name: /Thêm ghi chú/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Đổi chế độ riêng tư/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Xóa ghi chú/i })).toBeDisabled();
  });
});
