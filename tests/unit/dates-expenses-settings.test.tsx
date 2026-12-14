import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  FirestoreBucketItem,
  FirestoreDatePlan,
  FirestoreMilestone,
} from "@/lib/domain/dates";
import type { FirestoreExpense } from "@/lib/domain/expenses";
import { createEmptyHandbook } from "@/lib/domain/handbook";

const mockSetThemeId = vi.fn();
const mockRefreshSpace = vi.fn(async () => undefined);
const mockSignOutUser = vi.fn(async () => undefined);

const mockSpaceState = {
  mode: "cloud" as "loading" | "preview" | "cloud",
  authUser: { uid: "u1", email: "lan@example.com", displayName: "Lan" },
  space: {
    uid: "u1",
    displayName: "Lan",
    nickname: "",
    coupleId: "c1",
    coupleStatus: "active" as "solo" | "active" | "unpair_pending" | "archived",
    memberIds: ["u1", "u2"],
    inviteCode: "K7M4P9XQ" as string | null,
    inviteExpiresAt: "2026-12-20T00:00:00.000Z" as string | null,
    anniversaryDate: "2026-01-01",
    unpairRequestedBy: null as string | null,
    unpairEffectiveAt: null as string | null,
    unpairEffectiveAtMs: null as number | null,
    archiveExpiresAt: null as string | null,
    archiveExpiresAtMs: null as number | null,
    pendingMergeFromCoupleId: null,
  },
  coupleStatus: "active" as "solo" | "active" | "unpair_pending" | "archived",
  viewerProfile: { uid: "u1", displayName: "Lan", isPreview: false },
  partnerName: "Huy",
  themeId: "celadon" as const,
  setThemeId: mockSetThemeId,
  backgroundConfig: { preset: "petal" as const, tintOpacity: 0.7 },
  updateBackgroundConfig: vi.fn(async () => undefined),
  pendingMergeError: null,
  retryPendingMerge: vi.fn(async () => undefined),
  spaceError: null,
  refreshSpace: mockRefreshSpace,
  signOutUser: mockSignOutUser,
};

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
}));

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

const mockLoadDatePlans = vi.fn<(...args: unknown[]) => Promise<FirestoreDatePlan[]>>();
const mockCreateDatePlan = vi.fn<(...args: unknown[]) => Promise<FirestoreDatePlan>>();
const mockUpdateDatePlan = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockLoadBucketList = vi.fn<(...args: unknown[]) => Promise<FirestoreBucketItem[]>>();
const mockCreateBucketItem = vi.fn<(...args: unknown[]) => Promise<FirestoreBucketItem>>();
const mockLoadMilestones = vi.fn<(...args: unknown[]) => Promise<FirestoreMilestone[]>>();
const mockCreateMilestone = vi.fn<(...args: unknown[]) => Promise<FirestoreMilestone>>();
const mockCreateMemory = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({ id: "mem-1" }));
const mockLoadCoupleHandbooks = vi.fn<(...args: unknown[]) => Promise<unknown>>();

vi.mock("@/lib/firebase/dates", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/dates")>();
  return {
    ...actual,
    loadDatePlans: (...args: unknown[]) => mockLoadDatePlans(...args),
    createDatePlan: (...args: unknown[]) => mockCreateDatePlan(...args),
    updateDatePlan: (...args: unknown[]) => mockUpdateDatePlan(...args),
    loadBucketList: (...args: unknown[]) => mockLoadBucketList(...args),
    createBucketItem: (...args: unknown[]) => mockCreateBucketItem(...args),
    toggleBucketItemDone: vi.fn(async () => undefined),
    loadMilestones: (...args: unknown[]) => mockLoadMilestones(...args),
    createMilestone: (...args: unknown[]) => mockCreateMilestone(...args),
  };
});

vi.mock("@/lib/firebase/handbook", () => ({
  loadCoupleHandbooks: (...args: unknown[]) => mockLoadCoupleHandbooks(...args),
}));

vi.mock("@/lib/firebase/memories", () => ({
  createMemory: (...args: unknown[]) => mockCreateMemory(...args),
}));

let expenseSubCb: ((items: FirestoreExpense[]) => void) | null = null;
const mockSubscribeExpenses = vi.fn<(...args: unknown[]) => () => void>((_cid, cb) => {
  expenseSubCb = cb as (items: FirestoreExpense[]) => void;
  expenseSubCb([]);
  return () => {};
});
const mockCreateExpense = vi.fn<(...args: unknown[]) => Promise<FirestoreExpense>>();
const mockToggleExpenseSettled = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockDeleteExpense = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);

vi.mock("@/lib/firebase/expenses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/expenses")>();
  return {
    ...actual,
    subscribeExpenses: (...args: unknown[]) => mockSubscribeExpenses(...args),
    createExpense: (...args: unknown[]) => mockCreateExpense(...args),
    toggleExpenseSettled: (...args: unknown[]) => mockToggleExpenseSettled(...args),
    deleteExpense: (...args: unknown[]) => mockDeleteExpense(...args),
  };
});

const mockRefreshFirebaseInviteCode = vi.fn<(...args: unknown[]) => Promise<string>>(
  async () => "NEWC0DE8"
);
const mockJoinFirebaseCoupleWithMerge = vi.fn<(...args: unknown[]) => Promise<void>>(
  async () => undefined
);
vi.mock("@/lib/firebase/pairing", () => ({
  refreshFirebaseInviteCode: (...args: unknown[]) => mockRefreshFirebaseInviteCode(...args),
  joinFirebaseCoupleWithMerge: (...args: unknown[]) => mockJoinFirebaseCoupleWithMerge(...args),
}));

const mockRequestCoupleUnpair = vi.fn<(...args: unknown[]) => Promise<unknown>>(
  async () => ({ unpairEffectiveAt: "2026-12-21T00:00:00.000Z", unpairEffectiveAtMs: Date.now() + 7 * 86_400_000 })
);
const mockCancelCoupleUnpair = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockLeaveArchivedCouple = vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined);
const mockExportCoupleDataFromCloud = vi.fn<(...args: unknown[]) => Promise<unknown>>(
  async () => ({ exportedAt: "2026-12-14", memories: [] })
);
const mockDeleteMyAccountAndData = vi.fn<(...args: unknown[]) => Promise<void>>(
  async () => undefined
);

vi.mock("@/lib/firebase/safety", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/firebase/safety")>();
  return {
    ...actual,
    requestCoupleUnpair: (...args: unknown[]) => mockRequestCoupleUnpair(...args),
    cancelCoupleUnpair: (...args: unknown[]) => mockCancelCoupleUnpair(...args),
    leaveArchivedCouple: (...args: unknown[]) => mockLeaveArchivedCouple(...args),
    exportCoupleDataFromCloud: (...args: unknown[]) => mockExportCoupleDataFromCloud(...args),
    deleteMyAccountAndData: (...args: unknown[]) => mockDeleteMyAccountAndData(...args),
  };
});

vi.mock("@/lib/firebase/space-sync", () => ({
  recordCloudStreakActivity: vi.fn(async () => undefined),
}));

import { DatesWorkspace } from "@/components/dates/dates-workspace";
import { ExpensesWorkspace } from "@/components/expenses/expenses-workspace";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";

describe("Task 6: DatesWorkspace, ExpensesWorkspace & SettingsWorkspace", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockSpaceState.mode = "cloud";
    mockSpaceState.coupleStatus = "active";
    mockSpaceState.space.coupleStatus = "active";

    mockSetThemeId.mockClear();
    mockRefreshSpace.mockClear();
    mockLoadDatePlans.mockReset();
    mockCreateDatePlan.mockReset();
    mockLoadBucketList.mockReset();
    mockLoadMilestones.mockReset();
    mockLoadCoupleHandbooks.mockReset();
    mockCreateMemory.mockClear();
    mockCreateExpense.mockReset();
    mockRequestCoupleUnpair.mockClear();
    mockCancelCoupleUnpair.mockClear();
    mockLeaveArchivedCouple.mockClear();
    mockDeleteMyAccountAndData.mockReset();

    mockLoadDatePlans.mockResolvedValue([
      {
        id: "dp-1",
        createdBy: "u1",
        title: "Cà phê phố cổ",
        location: "Hà Nội",
        date: "2026-12-18",
        time: "19:00",
        statusLabel: "Đã hoàn thành",
        itinerary: [],
        checklist: [],
        createdAtMs: 1000,
      },
    ]);
    mockCreateDatePlan.mockImplementation(async (_c, _u, input) => ({
      id: "dp-new",
      createdBy: "u1",
      ...(input as Omit<FirestoreDatePlan, "id" | "createdBy" | "createdAtMs">),
      createdAtMs: Date.now(),
    }));
    mockLoadBucketList.mockResolvedValue([]);
    mockLoadMilestones.mockResolvedValue([]);
    mockLoadCoupleHandbooks.mockResolvedValue({
      coupleStatus: "active",
      partnerUid: "u2",
      mine: createEmptyHandbook("Lan"),
      partner: {
        ...createEmptyHandbook("Huy"),
        allergies: "Hải sản có vỏ",
        drinks: [{ name: "Trà nhài", detail: "ít đá" }],
      },
    });
    mockCreateExpense.mockImplementation(async (_c, _u, input) => ({
      id: "exp-new",
      createdBy: "u1",
      ...(input as Omit<FirestoreExpense, "id" | "createdBy" | "settled" | "createdAtMs">),
      settled: false,
      createdAtMs: Date.now(),
    }));

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            verdict: "good",
            label: "Trời đẹp",
            summary: "Nắng nhẹ 19°C",
            advice: "Đi dạo rất hợp",
            tempMinC: 15,
            tempMaxC: 21,
            rainProbPct: 10,
            windKmh: 8,
            weatherCode: 1,
            city: "Sa Pa",
            date: "2026-12-18",
            source: "live",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );
  });

  it("supports custom city weather search, handbook allergy filtering, calendar export, suggestion apply, and Save as Memory on DatesWorkspace", async () => {
    const { container } = render(<DatesWorkspace />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Cà phê phố cổ" })).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: /Lưu vào lịch điện thoại/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/api/dates/ics?")
    );
    expect(screen.getByRole("link", { name: /Thêm lên lịch mạng/i })).toHaveAttribute(
      "href",
      expect.stringContaining("calendar.google.com")
    );

    fireEvent.click(screen.getByRole("button", { name: /Lưu thành kỷ niệm/i }));
    await waitFor(() => {
      expect(mockCreateMemory).toHaveBeenCalledWith(
        "c1",
        "u1",
        "Lan",
        "",
        expect.objectContaining({ title: "Cà phê phố cổ" })
      );
    });

    fireEvent.click(screen.getByRole("tab", { name: "Gợi ý" }));
    const customCityInput = screen.getByLabelText(/Thành phố hoặc điểm đến khác/i);
    fireEvent.change(customCityInput, { target: { value: "Sa Pa" } });
    fireEvent.click(screen.getByRole("button", { name: /Xem dự báo/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("Sa%20Pa")
      );
      expect(screen.getByText(/Nắng nhẹ 19°C/)).toBeInTheDocument();
    });
    expect(container.textContent).not.toMatch(/Open-Meteo/i);

    fireEvent.click(screen.getAllByRole("button", { name: /Áp dụng vào Lịch hẹn/i })[0]!);
    await waitFor(() => {
      expect(mockCreateDatePlan).toHaveBeenCalled();
    });
  });

  it("maps Mình mời / Người ấy mời to canonical splitMode treat and renders bilateral summary on ExpensesWorkspace", async () => {
    render(<ExpensesWorkspace />);

    await waitFor(() => {
      expect(mockSubscribeExpenses).toHaveBeenCalled();
    });

    expenseSubCb?.([
      {
        id: "e1",
        createdBy: "u1",
        title: "Cà phê tối",
        amount: 200_000,
        category: "food",
        paidBy: "u1",
        paidByLabel: "Lan",
        splitMode: "equal",
        settled: false,
        spentDate: "2026-12-13",
        createdAtMs: 1000,
      },
    ]);

    await waitFor(() => {
      expect(screen.getByText(/1 khoản chi đã ghi/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/50\/50/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tất toán/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ghi chi tiêu/i }));
    fireEvent.change(screen.getByPlaceholderText(/Tên khoản chi/i), {
      target: { value: "Bó hoa nhỏ" },
    });
    fireEvent.change(screen.getByLabelText("Số tiền"), {
      target: { value: "150000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Huy mời" }));
    fireEvent.click(screen.getByRole("button", { name: /Lưu khoản chi/i }));

    await waitFor(() => {
      expect(mockCreateExpense).toHaveBeenCalledWith(
        "c1",
        "u1",
        expect.objectContaining({
          title: "Bó hoa nhỏ",
          amount: 150_000,
          splitMode: "treat",
          paidBy: "u2",
        })
      );
    });
  });

  it("handles 4-theme switching, TÁCH KHÔNG GIAN, XÓA TÀI KHOẢN recent-login error, and archived state on SettingsWorkspace", async () => {
    mockDeleteMyAccountAndData.mockRejectedValueOnce(
      new Error("Để bảo mật, vui lòng đăng xuất rồi đăng nhập lại trong 5 phút gần đây trước khi xóa tài khoản.")
    );

    const { rerender } = render(<SettingsWorkspace />);

    const paletteGroup = screen.getByRole("radiogroup", {
      name: "Chọn bảng màu không gian",
    });
    for (const [label, expectedId] of [
      ["Trà sữa ấm", "oatmilk"],
      ["Gốm chàm", "indigo"],
      ["Đêm rạp phim", "midnight"],
      ["Gốm men ngọc", "celadon"],
    ] as const) {
      fireEvent.click(within(paletteGroup).getByRole("radio", { name: label }));
      expect(mockSetThemeId).toHaveBeenCalledWith(expectedId);
    }

    fireEvent.click(screen.getByRole("button", { name: /Khu vực nhạy cảm/i }));
    fireEvent.click(screen.getByRole("button", { name: /Yêu cầu tách không gian/i }));
    fireEvent.change(screen.getByLabelText(/Nhập cụm từ xác nhận tách không gian/i), {
      target: { value: "TÁCH KHÔNG GIAN" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận tách \(7 ngày\)/i }));

    await waitFor(() => {
      expect(mockRequestCoupleUnpair).toHaveBeenCalledWith("c1", "u1");
    });

    fireEvent.click(screen.getByRole("button", { name: /Xóa vĩnh viễn tài khoản/i }));
    fireEvent.change(screen.getByLabelText(/Nhập cụm từ xác nhận xóa tài khoản/i), {
      target: { value: "XÓA TÀI KHOẢN" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận xóa tài khoản/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/đăng xuất rồi đăng nhập lại/i);
    });

    mockSpaceState.coupleStatus = "archived";
    mockSpaceState.space.coupleStatus = "archived";
    rerender(<SettingsWorkspace />);

    expect(
      screen.getByRole("button", { name: /Rời không gian đã lưu trữ/i })
    ).toBeInTheDocument();
  });
});
