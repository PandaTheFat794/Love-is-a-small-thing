import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileShell } from "@/components/layout/mobile-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/handbook",
}));

describe("MobileShell", () => {
  it("renders all 5 primary tabs and settings entry", () => {
    render(
      <MobileShell>
        <div>Nội dung thử nghiệm</div>
      </MobileShell>
    );

    expect(screen.getByText("Không gian")).toBeInTheDocument();
    expect(screen.getByText("Nhắn tin")).toBeInTheDocument();
    expect(screen.getByText("Kỷ niệm")).toBeInTheDocument();
    expect(screen.getByText("Hẹn hò")).toBeInTheDocument();
    expect(screen.getByText("Sổ tay")).toBeInTheDocument();
    expect(screen.getByLabelText("Cài đặt")).toHaveAttribute("href", "/settings");
    expect(screen.getByText("Nội dung thử nghiệm")).toBeInTheDocument();
  });
});
