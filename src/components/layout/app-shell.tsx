"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  CalendarHeart,
  Cloud,
  Home,
  Images,
  MessageCircle,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { QuickCreateSheet } from "@/components/layout/quick-create-sheet";
import { useSpace } from "@/components/providers/space-provider";
import { UnpairStatusBanner } from "@/components/safety/unpair-status-banner";
import { PinLockGate } from "@/components/security/pin-lock-gate";
import {
  BackgroundLayer,
  BackgroundPickerSheet,
} from "@/components/theme/background-picker";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import { t, type MessageKey } from "@/lib/i18n";

interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: typeof Home;
}

const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: "/", labelKey: "nav.today", icon: Home },
  { href: "/memories", labelKey: "nav.memories", icon: Images },
  { href: "/chat", labelKey: "nav.chat", icon: MessageCircle },
  { href: "/dates", labelKey: "nav.dates", icon: CalendarHeart },
  { href: "/handbook", labelKey: "nav.handbook", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    mode,
    space,
    coupleStatus,
    viewerProfile,
    pendingMergeError,
    retryPendingMerge,
    spaceError,
    refreshSpace,
  } = useSpace();

  const [quickOpen, setQuickOpen] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const isAuthScreen =
    pathname.startsWith("/login") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/invite");
  const isChatScreen = pathname.startsWith("/chat");
  const isSettingsScreen = pathname.startsWith("/settings");
  const isExpensesScreen = pathname.startsWith("/expenses");
  const hideMobileDock =
    isAuthScreen || isChatScreen || isSettingsScreen || isExpensesScreen;
  const hideMobileHeader = isAuthScreen || isChatScreen;

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-dvh bg-[var(--surface-stage)] text-ink-primary sm:py-4">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col bg-surface-canvas sm:min-h-[calc(100dvh-2rem)] sm:overflow-x-clip sm:rounded-[32px] sm:border sm:border-border-hairline sm:shadow-[0_24px_64px_rgba(17,24,39,0.08)]">
        <BackgroundLayer />
        <PinLockGate />

        {!hideMobileHeader && (
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border-hairline bg-surface-canvas/95 px-4 backdrop-blur-md">
            <Link
              href="/"
              className="inline-flex min-w-0 items-center gap-2 py-2 text-ink-primary"
            >
              <span className="font-sans truncate text-[18px] font-bold tracking-[-0.025em]">
                {t("app.name")}
              </span>
              <span
                aria-label={mode === "cloud" ? "Đã đồng bộ Cloud" : "Chế độ xem thử"}
                title={mode === "cloud" ? "Đã đồng bộ Cloud" : "Chế độ xem thử"}
                className="relative inline-flex shrink-0 items-center text-ink-muted"
              >
                <Cloud className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span
                  aria-hidden="true"
                  className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-surface-canvas ${
                    mode === "cloud" ? "bg-sage" : "bg-ink-muted/60"
                  }`}
                />
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                aria-label={t("app.quickCreate")}
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink-primary transition-colors hover:bg-surface-subtle"
              >
                <Plus className="h-5 w-5" strokeWidth={1.9} />
              </button>
              <Link
                href="/settings"
                aria-label={t("nav.settings")}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  isSettingsScreen
                    ? "bg-accent-soft text-accent-ink"
                    : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                }`}
              >
                <SlidersHorizontal className="h-[19px] w-[19px]" strokeWidth={1.8} />
              </Link>
            </div>
          </header>
        )}

        <main
          className={`relative z-10 flex-1 px-4 pt-3 ${
            hideMobileDock ? "pb-8" : "pb-6"
          }`}
        >
          {mode === "preview" && !isAuthScreen && (
            <div
              role="status"
              className="mb-3 flex items-center justify-between gap-2 rounded-full bg-surface-subtle px-3.5 py-1.5 text-xs"
            >
              <span className="truncate font-medium text-ink-secondary">
                {t("app.previewBanner")}
              </span>
              <Link
                href="/login"
                className="inline-flex min-h-[30px] shrink-0 items-center rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                {t("app.previewLoginCta")}
              </Link>
            </div>
          )}

          {pendingMergeError && (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between gap-3 rounded-[16px] bg-danger-soft px-4 py-2.5 text-xs text-danger"
            >
              <span>{pendingMergeError}</span>
              <button
                type="button"
                onClick={() => void retryPendingMerge()}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-surface-card px-3 py-1 font-semibold text-ink-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t("common.retry")}</span>
              </button>
            </div>
          )}

          {spaceError && (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between gap-3 rounded-[16px] bg-danger-soft px-4 py-2.5 text-xs text-danger"
            >
              <span>{spaceError}</span>
              <button
                type="button"
                onClick={() => void refreshSpace()}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-surface-card px-3 py-1 font-semibold text-ink-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t("common.retry")}</span>
              </button>
            </div>
          )}

          <UnpairStatusBanner />
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>

        {!hideMobileDock && (
          <div className="pb-safe sticky bottom-0 z-30 mt-auto border-t border-border-hairline bg-surface-card/95 backdrop-blur-md">
            <nav aria-label="Điều hướng chính" className="px-2 py-1">
              <ul className="flex items-stretch justify-between gap-1">
                {MOBILE_NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
                  const active = isRouteActive(href);
                  return (
                    <li key={href} className="min-w-0 flex-1">
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] transition-colors ${
                          active
                            ? "font-semibold text-accent"
                            : "font-medium text-ink-muted hover:text-ink-primary"
                        }`}
                      >
                        <Icon
                          className="h-5 w-5"
                          strokeWidth={active ? 2.2 : 1.75}
                        />
                        <span className="truncate leading-none">
                          {t(labelKey)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        )}

        <QuickCreateSheet
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
          title={t("app.quickCreate")}
          mode={mode}
          coupleId={space?.coupleId ?? null}
          viewerUid={viewerProfile.uid}
          viewerName={viewerProfile.displayName}
          readOnly={readOnly}
          onOpenBgPicker={() => setBgPickerOpen(true)}
        />

        <BackgroundPickerSheet
          open={bgPickerOpen}
          onClose={() => setBgPickerOpen(false)}
        />
      </div>
    </div>
  );
}
