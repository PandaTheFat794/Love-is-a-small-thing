"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookHeart,
  CalendarHeart,
  Camera,
  ChevronRight,
  Heart,
  Images,
  LayoutGrid,
  Lock,
  MessageCircleHeart,
  Plus,
  Settings,
  Wallet,
} from "lucide-react";
import { UnpairStatusBanner } from "@/components/safety/unpair-status-banner";
import { PinLockGate } from "@/components/security/pin-lock-gate";
import {
  BackgroundLayer,
  BackgroundPickerSheet,
} from "@/components/theme/background-picker";
import { ThemeSync } from "@/components/theme/palette-switcher";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { sendMissYouPulse } from "@/lib/chat/preview-store";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";
import { recordCloudStreakActivity } from "@/lib/firebase/space-sync";
import { t, type MessageKey } from "@/lib/i18n";
import { recordMyStreakActivity } from "@/lib/streak/daily-streak";

interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: typeof LayoutGrid;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", labelKey: "nav.today", icon: LayoutGrid },
  { href: "/memories", labelKey: "nav.memories", icon: Images },
  { href: "/chat", labelKey: "nav.chat", icon: MessageCircleHeart },
  { href: "/dates", labelKey: "nav.dates", icon: CalendarHeart },
  { href: "/handbook", labelKey: "nav.handbook", icon: BookHeart },
];

export function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [quickOpen, setQuickOpen] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [pulseFeedback, setPulseFeedback] = useState(false);

  const isAuthScreen =
    pathname.startsWith("/login") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/invite");
  const isChatScreen = pathname.startsWith("/chat");
  const isSettingsScreen = pathname.startsWith("/settings");
  const hideDock = isAuthScreen || isChatScreen || isSettingsScreen;
  const hideTopHeader = isAuthScreen || isChatScreen;

  const handleQuickPulse = () => {
    sendMissYouPulse("Bạn");
    recordMyStreakActivity();
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (user && isFirebaseConfigured()) {
      void getUserSpace(user.uid).then((space) => {
        if (space) void recordCloudStreakActivity(space.coupleId, user.uid);
      });
    }
    setPulseFeedback(true);
    setTimeout(() => {
      setPulseFeedback(false);
      setQuickOpen(false);
    }, 650);
  };

  const renderNavLink = ({ href, labelKey, icon: Icon }: NavItem) => {
    const isActive =
      href === "/" ? pathname === "/" : pathname.startsWith(href);

    return (
      <li key={href} className="min-w-0 flex-1">
        <Link
          href={href}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] transition-colors ${
            isActive
              ? "bg-accent-soft font-semibold text-accent"
              : "font-medium text-ink-muted hover:text-ink-primary"
          }`}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
          <span className="truncate">{t(labelKey)}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="desk-surface min-h-dvh text-ink-primary sm:py-4">
      <div className="paper-sheet relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden border-paper-border sm:min-h-[calc(100dvh-2rem)] sm:rounded-[34px] sm:border sm:shadow-[0_24px_60px_-28px_rgba(110,28,54,0.22)]">
        <BackgroundLayer />
        <ThemeSync />
        <PinLockGate />

        {!hideTopHeader && (
          <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-5 pb-2 pt-3.5">
            <Link
              href="/"
              className="bento-tile inline-flex min-w-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold tracking-[-0.015em] text-ink-primary transition-colors hover:border-accent/40"
            >
              <Heart aria-hidden="true" className="h-3.5 w-3.5 shrink-0 fill-accent text-accent" />
              <span className="truncate">{t("app.name")}</span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                aria-label="Tạo nhanh điều nhỏ bé"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-paper-border-strong bg-accent-soft text-accent shadow-[0_6px_16px_-8px_rgba(110,28,54,0.14)] transition-colors active:scale-90 hover:bg-blush-velvet/75"
              >
                <Plus className="h-4.5 w-4.5" strokeWidth={2.3} />
              </button>

              <Link
                href="/settings"
                aria-label={t("nav.settings")}
                className={`bento-tile flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                  isSettingsScreen
                    ? "border-accent text-accent"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Settings className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </Link>
            </div>
          </header>
        )}

        <main
          className={`relative z-10 flex-1 px-5 ${
            hideDock ? "pb-6 pt-3" : "pb-28 pt-2"
          }`}
        >
          <UnpairStatusBanner />
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>

        {!hideDock && (
          <nav
            aria-label="Điều hướng chính"
            className="dock-pill-shadow fixed bottom-3.5 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-[374px] -translate-x-1/2 rounded-full border border-paper-border bg-paper-surface/95 px-2 py-1.5 backdrop-blur-xl sm:bottom-7"
          >
            <ul className="flex items-center justify-between gap-0.5">
              {NAV_ITEMS.map(renderNavLink)}
            </ul>
          </nav>
        )}

        <BottomSheet
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
          title="Tạo nhanh điều nhỏ bé"
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/memories"
                onClick={() => setQuickOpen(false)}
                className="flex flex-col items-start gap-2 rounded-[20px] bg-accent-soft p-4 text-left transition-transform active:scale-95"
              >
                <Camera className="h-5 w-5 text-accent" strokeWidth={1.8} />
                <div>
                  <p className="text-sm font-bold text-ink-primary">
                    Đăng khoảnh khắc
                  </p>
                  <p className="text-xs text-accent">Ảnh, Nhật ký &amp; Bản đồ</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleQuickPulse}
                className="hero-rose-gradient flex flex-col items-start gap-2 rounded-[20px] p-4 text-left text-white transition-transform active:scale-95"
              >
                <Heart className="h-5 w-5 fill-current" />
                <div>
                  <p className="text-sm font-bold">
                    {pulseFeedback ? "Đã gửi nhịp nhớ!" : "Gửi nhịp nhớ"}
                  </p>
                  <p className="text-xs text-white/85">Rung nhẹ máy người ấy</p>
                </div>
              </button>

              <Link
                href="/dates"
                onClick={() => setQuickOpen(false)}
                className="flex flex-col items-start gap-2 rounded-[20px] bg-sage-soft p-4 text-left transition-transform active:scale-95"
              >
                <CalendarHeart
                  className="h-5 w-5 text-sage"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-sm font-bold text-ink-primary">
                    Lên lịch hẹn
                  </p>
                  <p className="text-xs text-sage">Gợi ý thời tiết & nhắc lịch</p>
                </div>
              </Link>

              <Link
                href="/handbook"
                onClick={() => setQuickOpen(false)}
                className="flex flex-col items-start gap-2 rounded-[20px] bg-ochre-soft p-4 text-left transition-transform active:scale-95"
              >
                <Lock className="h-5 w-5 text-ochre" strokeWidth={1.8} />
                <div>
                  <p className="text-sm font-bold text-ink-primary">
                    Ghi chú bí mật
                  </p>
                  <p className="text-xs text-ochre">Lưu vào kho riêng tư</p>
                </div>
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/expenses"
                onClick={() => setQuickOpen(false)}
                className="flex items-center gap-2.5 rounded-2xl bg-paper-soft px-3.5 py-3 text-xs font-semibold text-ink-primary transition-colors hover:bg-blush-velvet/60"
              >
                <Wallet className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
                <span>Ghi chi tiêu</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setQuickOpen(false);
                  setBgPickerOpen(true);
                }}
                className="flex items-center justify-between rounded-2xl bg-paper-soft px-3.5 py-3 text-xs font-medium text-ink-primary transition-colors hover:bg-blush-velvet/60"
              >
                <span>Đổi nền &amp; Chủ đề</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            </div>
          </div>
        </BottomSheet>

        <BackgroundPickerSheet
          open={bgPickerOpen}
          onClose={() => setBgPickerOpen(false)}
        />
      </div>
    </div>
  );
}
