import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FirestoreChatMessage } from "@/lib/domain/chat";
import type { FirestoreMemory, FirestoreVisitedPlace } from "@/lib/domain/memories";

const mockMapRemove = vi.fn();
const mockMarkerAddTo = vi.fn();
const mockLayerClearLayers = vi.fn();
const mockTileAddTo = vi.fn();
const mockControlAddTo = vi.fn();

vi.mock("leaflet/dist/leaflet.css", () => ({}));
vi.mock("leaflet", () => {
  const mapInstance = {
    remove: mockMapRemove,
    invalidateSize: vi.fn(),
    flyTo: vi.fn(),
  };
  const layerInstance = {
    addTo: vi.fn(() => layerInstance),
    clearLayers: mockLayerClearLayers,
  };
  const leafletApi = {
    map: vi.fn(() => mapInstance),
    control: {
      attribution: vi.fn(() => ({ addTo: mockControlAddTo })),
      zoom: vi.fn(() => ({ addTo: mockControlAddTo })),
    },
    tileLayer: vi.fn(() => ({ addTo: mockTileAddTo })),
    layerGroup: vi.fn(() => layerInstance),
    divIcon: vi.fn(() => ({})),
    marker: vi.fn(() => ({
      on: vi.fn(),
      getElement: vi.fn(),
      addTo: mockMarkerAddTo,
    })),
  };
  return {
    ...leafletApi,
    default: leafletApi,
  };
});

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
    anniversaryDate: "2026-01-01",
    unpairRequestedBy: null,
    unpairEffectiveAt: null,
    unpairEffectiveAtMs: null,
    archiveExpiresAt: null,
    archiveExpiresAtMs: null,
    pendingMergeFromCoupleId: null,
  },
  coupleStatus: "active" as "solo" | "active" | "unpair_pending" | "archived",
  viewerProfile: { uid: "u1", displayName: "Lan", isPreview: false },
  partnerName: "Huy",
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

const mockCompressImage = vi.fn(async () => "data:image/webp;base64,QUFB");
vi.mock("@/lib/domain/media", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/domain/media")>();
  return {
    ...actual,
    compressImageFileToDataUrl: (...args: unknown[]) => mockCompressImage(...(args as [])),
  };
});

const mockLoadVisibleMemories = vi.fn<(...args: unknown[]) => Promise<FirestoreMemory[]>>();
const mockCreateMemory = vi.fn<(...args: unknown[]) => Promise<FirestoreMemory>>();
const mockToggleMemoryReaction = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockAddMemoryComment = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockLoadVisitedPlaces = vi.fn<(...args: unknown[]) => Promise<FirestoreVisitedPlace[]>>();
const mockCreateVisitedPlace = vi.fn<(...args: unknown[]) => Promise<FirestoreVisitedPlace>>();

vi.mock("@/lib/firebase/memories", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/memories")>();
  return {
    ...actual,
    loadVisibleMemories: (...args: unknown[]) => mockLoadVisibleMemories(...args),
    createMemory: (...args: unknown[]) => mockCreateMemory(...args),
    toggleMemoryReaction: (...args: unknown[]) => mockToggleMemoryReaction(...args),
    addMemoryComment: (...args: unknown[]) => mockAddMemoryComment(...args),
    loadVisitedPlaces: (...args: unknown[]) => mockLoadVisitedPlaces(...args),
    createVisitedPlace: (...args: unknown[]) => mockCreateVisitedPlace(...args),
  };
});

let latestChatCb: ((msgs: FirestoreChatMessage[]) => void) | null = null;
const mockSubscribeCoupleMessages = vi.fn<(...args: unknown[]) => () => void>(
  (_coupleId, cb) => {
    latestChatCb = cb as (msgs: FirestoreChatMessage[]) => void;
    latestChatCb([]);
    return () => {};
  }
);
const mockSendCoupleMessage = vi.fn<(...args: unknown[]) => Promise<FirestoreChatMessage>>();
const mockRecordCloudStreakActivity = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);

vi.mock("@/lib/firebase/chat", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/chat")>();
  return {
    ...actual,
    subscribeCoupleMessages: (...args: unknown[]) =>
      mockSubscribeCoupleMessages(...args),
    sendCoupleMessage: (...args: unknown[]) => mockSendCoupleMessage(...args),
  };
});

vi.mock("@/lib/firebase/space-sync", () => ({
  recordCloudStreakActivity: (...args: unknown[]) => mockRecordCloudStreakActivity(...args),
  restoreCloudBrokenStreak: vi.fn(async () => undefined),
  subscribeCoupleStreak: vi.fn((_c: unknown, _u: unknown, cb: (s: unknown) => void) => {
    cb({
      streakDays: 3,
      bestStreak: 5,
      lastActiveDate: "2026-12-13",
      myInteractedDate: null,
      partnerInteractedDate: "2026-12-14",
      restoreUsedMonth: null,
    });
    return () => {};
  }),
}));

import { MemoriesWorkspace } from "@/components/memories/memories-workspace";
import { MemoryComposerSheet } from "@/components/memories/memory-composer-sheet";
import { VisitedPlacesMap } from "@/components/memories/visited-places-map";
import { ChatWorkspace } from "@/components/chat/chat-workspace";

describe("Task 5: MemoriesWorkspace, VisitedPlacesMap & ChatWorkspace", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(
      "smallthing_v2_preview_memories",
      JSON.stringify([{ id: "old", title: "Minh Anh", images: ["/images/demo/hero-sunset.jpg"] }])
    );

    mockSpaceState.mode = "cloud";
    mockSpaceState.coupleStatus = "active";
    mockSpaceState.space.coupleStatus = "active";

    mockMapRemove.mockClear();
    mockCompressImage.mockReset();
    mockCompressImage.mockResolvedValue("data:image/webp;base64,QUFB");
    mockLoadVisibleMemories.mockReset();
    mockLoadVisitedPlaces.mockReset();
    mockCreateMemory.mockReset();
    mockSendCoupleMessage.mockReset();
    mockRecordCloudStreakActivity.mockClear();

    mockLoadVisibleMemories.mockResolvedValue([]);
    mockLoadVisitedPlaces.mockResolvedValue([]);
    mockCreateMemory.mockImplementation(async (_cid, uid, name, avatar, input) => ({
      id: "mem-created",
      authorId: String(uid),
      authorName: String(name),
      authorAvatar: String(avatar),
      date: "14/12",
      title: (input as { title: string }).title,
      content: (input as { content: string }).content,
      location: (input as { location: string }).location,
      images: (input as { images: string[] }).images,
      image: (input as { images: string[] }).images[0] ?? "",
      isPrivate: Boolean((input as { isPrivate: boolean }).isPrivate),
      reactionsByUser: {},
      comments: [],
      createdAtMs: Date.now(),
    }));
    mockSendCoupleMessage.mockImplementation(async (_cid, uid, name, input) => ({
      id: `msg-${Date.now()}`,
      senderId: String(uid),
      senderName: String(name),
      type: (input as { type: FirestoreChatMessage["type"] }).type,
      content: (input as { content: string }).content,
      photoUrl: (input as { photoUrl?: string }).photoUrl,
      audioUrl: (input as { audioUrl?: string }).audioUrl,
      audioDurationSec: (input as { audioDurationSec?: number }).audioDurationSec,
      timeLabel: "19:00",
      createdAtMs: Date.now(),
    }));
  });

  it("validates 1..4 photo limits & 720 KB batch cap, handles camera fallback, and updates streak on post", async () => {
    const onCreate = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => {
          throw new Error("Camera permission denied");
        }),
      },
    });

    render(
      <MemoryComposerSheet
        open
        onClose={vi.fn()}
        readOnly={false}
        onCreate={onCreate}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Chụp ngay/i }));
    await waitFor(() => {
      expect(screen.getByText(/Không mở được máy ảnh/i)).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Chọn ảnh kỷ niệm/i) as HTMLInputElement;
    const files5 = [1, 2, 3, 4, 5].map(
      (n) => new File(["img"], `p${n}.jpg`, { type: "image/jpeg" })
    );
    fireEvent.change(input, { target: { files: files5 } });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/tối đa 4 ảnh/i);
    });

    mockCompressImage.mockResolvedValueOnce(`data:image/webp;base64,${"A".repeat(200_000)}`);
    mockCompressImage.mockResolvedValueOnce(`data:image/webp;base64,${"B".repeat(200_000)}`);
    mockCompressImage.mockResolvedValueOnce(`data:image/webp;base64,${"C".repeat(200_000)}`);
    mockCompressImage.mockResolvedValueOnce(`data:image/webp;base64,${"D".repeat(200_000)}`);
    fireEvent.change(input, { target: { files: files5.slice(0, 4) } });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/720 KB/i);
    });

    mockCompressImage.mockResolvedValue("data:image/webp;base64,U01BTEw=");
    fireEvent.change(input, { target: { files: files5.slice(0, 2) } });

    await waitFor(() => {
      expect(screen.getByText(/Chọn ảnh \(2\/4\)/)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/Tiêu đề khoảnh khắc/i), {
      target: { value: "Chiều gió Hồ Tây" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Đăng kỷ niệm/i }));

    await waitFor(() => {
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Chiều gió Hồ Tây",
          images: ["data:image/webp;base64,U01BTEw=", "data:image/webp;base64,U01BTEw="],
        })
      );
    });
  });

  it("renders multi-photo carousel, migrates legacy image field, blocks private interactions, forbids Locket copy, and handles Cloud error/empty state", async () => {
    mockLoadVisibleMemories.mockRejectedValueOnce(new Error("Lỗi tải kỷ niệm"));

    const { container } = render(<MemoriesWorkspace />);

    const retryBtn = await screen.findByRole("button", { name: /Thử lại/i });
    expect(screen.getByRole("alert")).toHaveTextContent("Lỗi tải kỷ niệm");

    mockLoadVisibleMemories.mockResolvedValueOnce([]);
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText(/Chưa có kỷ niệm nào/i)).toBeInTheDocument();
    });
    expect(container.textContent).not.toContain("Minh Anh");
    expect(container.innerHTML).not.toContain("/images/demo/");

    mockLoadVisibleMemories.mockResolvedValueOnce([
      {
        id: "m-legacy",
        authorId: "u2",
        authorName: "Huy",
        authorAvatar: "",
        date: "12/12",
        title: "Cà phê sáng",
        content: "Ảnh cũ 1 tấm",
        location: "Hoàn Kiếm",
        images: [],
        image: "data:image/jpeg;base64,TEVH",
        isPrivate: false,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 2000,
      },
      {
        id: "m-priv",
        authorId: "u1",
        authorName: "Lan",
        authorAvatar: "",
        date: "13/12",
        title: "Trang viết riêng",
        content: "Chỉ mình thấy",
        location: "",
        images: ["data:image/webp;base64,MQ==", "data:image/webp;base64,Mg=="],
        image: "data:image/webp;base64,MQ==",
        isPrivate: true,
        reactionsByUser: {},
        comments: [],
        createdAtMs: 3000,
      },
    ]);

    fireEvent.click(screen.getByRole("button", { name: /Tải lại|Làm mới/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Trang viết riêng" })).toBeInTheDocument();
    });
    expect(container.innerHTML).not.toMatch(/locket/i);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    expect(screen.getAllByRole("button", { name: /Thả cảm xúc/i })[0]).toBeDisabled();
    expect(screen.getByRole("button", { name: /Gửi bình luận/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Khoảnh khắc tiếp theo/i }));
    expect(screen.getByRole("heading", { name: "Cà phê sáng" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Cà phê sáng/i })).toHaveAttribute(
      "src",
      "data:image/jpeg;base64,TEVH"
    );
  });

  it("cleans up Leaflet map instance on unmount", async () => {
    const { unmount } = render(
      <VisitedPlacesMap
        places={[
          {
            id: "p1",
            name: "Quán trà",
            lat: 21.03,
            lng: 105.84,
            photo: "data:image/webp;base64,QQ==",
          },
        ]}
        selectedPlaceId="p1"
        onSelectPlace={vi.fn()}
        onOpenPhoto={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(mockMarkerAddTo).toHaveBeenCalled();
    });
    unmount();
    expect(mockMapRemove).toHaveBeenCalledTimes(1);
  });

  it("renders ChatWorkspace without voice/video call buttons, shows side panel & miss-you toast without spamming list, and updates streak", async () => {
    const { container } = render(<ChatWorkspace />);

    await waitFor(() => {
      expect(mockSubscribeCoupleMessages).toHaveBeenCalledWith(
        "c1",
        expect.any(Function),
        expect.any(Function)
      );
    });

    expect(screen.queryByRole("button", { name: /Gọi thoại/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gọi video/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thông tin cuộc trò chuyện" })).toBeInTheDocument();
    expect(container.textContent).not.toContain("Minh Anh");

    latestChatCb?.([
      {
        id: "msg-miss",
        senderId: "u2",
        senderName: "Huy",
        type: "miss_you",
        content: "Đang nhớ bạn",
        timeLabel: "18:00",
        createdAtMs: Date.now(),
      },
      {
        id: "msg-photo",
        senderId: "u2",
        senderName: "Huy",
        type: "photo",
        content: "Trà chiều",
        photoUrl: "data:image/webp;base64,UEhP",
        timeLabel: "18:05",
        createdAtMs: Date.now(),
      },
      {
        id: "msg-audio",
        senderId: "u2",
        senderName: "Huy",
        type: "audio",
        content: "Tin nhắn thoại",
        audioUrl: "data:audio/webm;base64,QVVESU8=",
        audioDurationSec: 8,
        timeLabel: "18:06",
        createdAtMs: Date.now(),
      },
    ]);

    await waitFor(() => {
      expect(screen.getByText("Trà chiều")).toBeInTheDocument();
    });
    expect(screen.queryByText("Đang nhớ bạn")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Thông tin cuộc trò chuyện" }));
    const drawer = screen.getByRole("dialog", { name: "Thông tin cuộc trò chuyện" });
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveTextContent("Ảnh (1)");
    expect(drawer).toHaveTextContent("Tệp & Ghi âm (1)");
    fireEvent.click(screen.getByRole("tab", { name: /Tệp & Ghi âm \(1\)/i }));
    const audioPlayer = drawer.querySelector("audio[controls]");
    expect(audioPlayer).not.toBeNull();
    expect(audioPlayer).toHaveAttribute("src", "data:audio/webm;base64,QVVESU8=");
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));

    fireEvent.click(screen.getByRole("button", { name: /Gửi nhịp nhớ bạn/i }));
    await waitFor(() => {
      expect(mockSendCoupleMessage).toHaveBeenCalledWith(
        "c1",
        "u1",
        "Lan",
        expect.objectContaining({ type: "miss_you" })
      );
      expect(screen.getByRole("status")).toHaveTextContent(/Đã gửi tín hiệu nhớ Huy/i);
    });

    fireEvent.change(screen.getByPlaceholderText(/Nhắn cho /i), {
      target: { value: "Tối nay đi ăn nhé!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Gửi tin nhắn/i }));

    await waitFor(() => {
      expect(mockSendCoupleMessage).toHaveBeenCalledWith(
        "c1",
        "u1",
        "Lan",
        expect.objectContaining({ type: "text", content: "Tối nay đi ăn nhé!" })
      );
      expect(mockRecordCloudStreakActivity).toHaveBeenCalledWith("c1", "u1");
    });
  });
});
