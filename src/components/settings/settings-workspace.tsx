"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { useSpace } from "@/components/providers/space-provider";
import { BackupDangerCard } from "@/components/settings/backup-danger-card";
import { PairingCard } from "@/components/settings/pairing-card";
import { SecurityThemeCard } from "@/components/settings/security-theme-card";
import { loadPreviewInviteCode, savePreviewInviteCode } from "@/lib/preview/store";

export function SettingsWorkspace() {
  const {
    mode,
    authUser,
    space,
    coupleStatus,
    partnerName,
    refreshSpace,
    signOutUser,
  } = useSpace();

  const [previewCode, setPreviewCode] = useState("K7M4P9XQ");

  useEffect(() => {
    if (mode !== "preview") return;
    const saved = loadPreviewInviteCode();
    if (saved) {
      setPreviewCode(saved);
    } else {
      savePreviewInviteCode("K7M4P9XQ");
    }
  }, [mode]);

  if (mode === "loading") {
    return (
      <div aria-label="Đang tải cài đặt" className="space-y-4">
        <div className="h-56 animate-pulse rounded-[24px] bg-surface-subtle" />
        <div className="h-72 animate-pulse rounded-[24px] bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Quay lại Không gian"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-sans truncate text-[22px] font-bold tracking-[-0.02em] text-ink-primary">
              Cài đặt không gian
            </h1>
            <p className="truncate text-xs text-ink-secondary">
              Ghép đôi, mã PIN, chủ đề và sao lưu dữ liệu.
            </p>
          </div>
        </div>

        {mode === "cloud" && (
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-border-hairline bg-surface-card px-4 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
          >
            <LogOut className="h-4 w-4" />
            <span>Đăng xuất</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-5">
          <PairingCard
            mode={mode}
            space={space}
            partnerName={partnerName}
            previewCode={previewCode}
            onPreviewCodeChange={setPreviewCode}
            onRefreshSpace={refreshSpace}
          />
          <BackupDangerCard
            mode={mode}
            authUid={authUser?.uid ?? null}
            space={space}
            coupleStatus={coupleStatus}
            onRefreshSpace={refreshSpace}
          />
        </div>

        <SecurityThemeCard />
      </div>
    </div>
  );
}
