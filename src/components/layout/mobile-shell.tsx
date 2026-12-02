"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  CalendarHeart,
  Heart,
  Images,
  MessageCircleHeart,
  Settings,
} from "lucide-react";
import { PinLockGate } from "@/components/security/pin-lock-gate";
import { ThemeSync } from "@/components/theme/palette-switcher";
import { t, type MessageKey } from "@/lib/i18n";

interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: typeof Heart;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", labelKey: "nav.today", icon: Heart },
  { href: "/chat", labelKey: "nav.chat", icon: MessageCircleHeart },
  { href: "/memories", labelKey: "nav.memories", icon: Images },
  { href: "/dates", labelKey: "nav.dates", icon: CalendarHeart },
  { href: "/handbook", labelKey: "nav.handbook", icon: BookHeart },
];

export function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="desk-surface min-h-dvh text-ink-primary sm:py-4">
      <div className="paper-sheet relative mx-auto flex min-h-dvh w-full max-w-md flex-col border-paper-border sm:min-h-[calc(100dvh-2rem)] sm:overflow-hidden sm:rounded-[32px] sm:border sm:shadow-[0_24px_60px_-28px_rgba(35,16,24,0.24)]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-paper-border/80 bg-paper-bg/88 px-5 py-3.5 backdrop-blur-md">
          <Link href="/" className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-accent"
            />
            <span className="font-serif text-[18px] font-semibold tracking-[-0.02em] text-ink-primary">
              {t("app.name")}
            </span>
          </Link>

          <Link
            href="/settings"
            aria-label={t("nav.settings")}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              pathname === "/settings"
                ? "text-accent"
                : "text-ink-secondary hover:bg-paper-soft hover:text-ink-primary"
            }`}
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>
        </header>

        <ThemeSync />
        <PinLockGate />

        <main className="flex-1 px-5 pb-28 pt-5">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>

        <nav
          aria-label="Điều hướng chính"
          className="pb-safe fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-paper-border bg-white/92 px-2 pt-2 backdrop-blur-xl sm:bottom-4 sm:rounded-b-[32px] sm:border-x sm:border-b"
        >
          <ul className="grid grid-cols-5 gap-0.5">
            {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
              const isActive =
                href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(href);

              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10.5px] transition-colors ${
                      isActive
                        ? "font-semibold text-accent"
                        : "font-medium text-ink-muted hover:text-ink-primary"
                    }`}
                  >
                    <Icon
                      className="h-[19px] w-[19px]"
                      strokeWidth={isActive ? 2.25 : 1.7}
                    />
                    <span className="whitespace-nowrap">{t(labelKey)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
