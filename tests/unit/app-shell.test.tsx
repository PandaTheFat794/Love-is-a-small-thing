import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinRecord, savePinRecord, setPinSessionUnlocked } from "@/lib/domain/pin-lock";

const mockAuthState = {
  user: null as null | { uid: string; email?: string; displayName?: string },
  listeners: new Set<(u: unknown) => void>(),
};

const unsubCallbacks: ReturnType<typeof vi.fn>[] = [];
const mockFinalizeUnpairIfDue = vi.fn(async (s: unknown) => s);
const mockResumePendingSoloMerge = vi.fn(async () => ({ resumed: false, migratedCount: 0 }));
const mockGetUserSpace = vi.fn(async (): Promise<unknown> => null);

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (u: unknown) => void) => {
    mockAuthState.listeners.add(cb);
    cb(mockAuthState.user);
    return () => mockAuthState.listeners.delete(cb);
  }),
  signOut: vi.fn(async () => undefined),
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join("/") })),
  onSnapshot: vi.fn(() => {
    const unsub = vi.fn();
    unsubCallbacks.push(unsub);
    return unsub;
  }),
}));

vi.mock("@/lib/firebase/client", () => ({
  getFirebaseAuth: () => ({ __mockAuth: true }),
  getFirebaseDb: () => ({ __mockDb: true }),
  isFirebaseConfigured: () => true,
}));

vi.mock("@/lib/firebase/pairing", () => ({
  getUserSpace: () => mockGetUserSpace(),
  resumePendingSoloMerge: () => mockResumePendingSoloMerge(),
}));

vi.mock("@/lib/firebase/safety", () => ({
  finalizeUnpairIfDue: (s: unknown) => mockFinalizeUnpairIfDue(s),
  cancelCoupleUnpair: vi.fn(async () => undefined),
}));

vi.mock("@/lib/firebase/space-sync", () => ({
  subscribeCoupleBackgroundConfig: vi.fn(() => {
    const unsub = vi.fn();
    unsubCallbacks.push(unsub);
    return unsub;
  }),
  saveCoupleBackgroundConfig: vi.fn(async () => undefined),
}));

import { SpaceProvider } from "@/components/providers/space-provider";
import { AppShell } from "@/components/layout/app-shell";

describe("Task 3: SpaceProvider, Responsive AppShell & PinLockGate", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockAuthState.user = null;
    mockAuthState.listeners.clear();
    unsubCallbacks.length = 0;
    mockFinalizeUnpairIfDue.mockClear();
    mockResumePendingSoloMerge.mockClear();
    mockGetUserSpace.mockReset();
  });

  it("renders mobile-first 5-tab floating dock, quick create sheet, and Preview mode pill without desktop sidebar", async () => {
    render(
      <SpaceProvider>
        <AppShell>
          <div>Nội dung chính</div>
        </AppShell>
      </SpaceProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText("Bạn đang xem thử dữ liệu mẫu").length).toBeGreaterThan(0);
    });
    expect(screen.getAllByRole("link", { name: "Đăng nhập để lưu thật" })[0]).toHaveAttribute("href", "/login");

    expect(screen.queryByLabelText("Thanh điều hướng máy tính")).not.toBeInTheDocument();

    const bottomNav = screen.getByRole("navigation", { name: "Điều hướng chính" });
    expect(bottomNav).toBeInTheDocument();
    expect(bottomNav.querySelectorAll("a")).toHaveLength(5);

    const quickBtn = screen.getAllByRole("button", { name: "Tạo nhanh điều nhỏ bé" })[0]!;
    fireEvent.click(quickBtn);
    expect(screen.getByRole("dialog", { name: "Tạo nhanh điều nhỏ bé" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ghi chi tiêu/i })).toHaveAttribute("href", "/expenses");
  });

  it("hides Preview banner in Cloud mode, resumes pending merge, shows expired archive notice, and cleans up listeners on unmount", async () => {
    window.localStorage.setItem("smallthing_v2_preview_mine", JSON.stringify({ name: "Minh Anh" }));
    mockAuthState.user = { uid: "u1", email: "a@example.com", displayName: "Lan" };

    const expiredSpace = {
      uid: "u1",
      displayName: "Lan",
      nickname: "",
      coupleId: "c1",
      coupleStatus: "archived" as const,
      memberIds: ["u1", "u2"],
      inviteCode: null,
      inviteExpiresAt: null,
      anniversaryDate: "2025-01-01",
      unpairRequestedBy: "u1",
      unpairEffectiveAt: "2026-11-01T00:00:00.000Z",
      unpairEffectiveAtMs: 1_760_000_000_000,
      archiveExpiresAt: "2026-12-01T00:00:00.000Z",
      archiveExpiresAtMs: Date.now() - 10_000,
      pendingMergeFromCoupleId: "solo-old",
    };
    mockGetUserSpace.mockResolvedValue(expiredSpace);
    mockFinalizeUnpairIfDue.mockResolvedValue(expiredSpace);

    const { unmount } = render(
      <SpaceProvider>
        <AppShell>
          <div>Trang thật</div>
        </AppShell>
      </SpaceProvider>
    );

    await waitFor(() => {
      expect(mockResumePendingSoloMerge).toHaveBeenCalled();
      expect(mockFinalizeUnpairIfDue).toHaveBeenCalled();
    });

    expect(screen.queryByText("Bạn đang xem thử dữ liệu mẫu")).not.toBeInTheDocument();
    expect(screen.getByText(/Rời không gian đã lưu trữ/)).toBeInTheDocument();

    unmount();
    expect(unsubCallbacks.length).toBeGreaterThan(0);
    for (const unsub of unsubCallbacks) {
      expect(unsub).toHaveBeenCalled();
    }
  });

  it("locks PinLockGate keypad for 30s after 5 wrong attempts", async () => {
    const rec = await createPinRecord("1403");
    savePinRecord(rec);
    setPinSessionUnlocked(false);

    render(
      <SpaceProvider>
        <AppShell>
          <div>Đã mở</div>
        </AppShell>
      </SpaceProvider>
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Mở khóa ứng dụng bằng mã PIN 4 số",
    });
    expect(dialog).toBeInTheDocument();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      for (const digit of ["9", "9", "9", "9"]) {
        fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${digit}$`) }));
      }
      await waitFor(() => {
        if (attempt < 4) {
          expect(screen.getByText("Mã PIN chưa đúng. Thử lại nhé.")).toBeInTheDocument();
        } else {
          expect(screen.getByText(/Thử lại sau \d+ giây/)).toBeInTheDocument();
        }
      });
    }

    expect(screen.getByRole("button", { name: /^1$/ })).toBeDisabled();
  });
});
