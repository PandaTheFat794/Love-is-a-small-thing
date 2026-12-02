"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { PaletteSwitcher } from "@/components/theme/palette-switcher";
import { t } from "@/lib/i18n";

const SAMPLE_INVITE_CODE = "LOVE7A";

export function SettingsPreview() {
  const [copiedCode, setCopiedCode] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(true);
  const [emailReminder, setEmailReminder] = useState(true);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(SAMPLE_INVITE_CODE);
    } catch {
      // Fallback for non-HTTPS preview environments
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("settings.title")}
        </h1>
      </header>

      {/* Pairing Row */}
      <section className="paper-card rounded-[22px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink-primary">
              {t("settings.pairing")}
            </h2>
            <p className="tabular-nums font-serif text-xl font-semibold tracking-[0.16em] text-ink-primary">
              {SAMPLE_INVITE_CODE}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-bg px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent"
          >
            {copiedCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-sage" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Sao chép mã</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Theme Palette */}
      <section className="paper-card rounded-[22px] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-ink-primary">
          Chủ đề màu sắc
        </h2>
        <PaletteSwitcher />
      </section>

      {/* iOS-style Privacy & Reminders List */}
      <section className="paper-card divide-y divide-paper-border rounded-[22px]">
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div>
            <p className="text-sm font-medium text-ink-primary">
              {t("settings.pinLock")}
            </p>
            <p className="text-xs text-ink-muted">Khóa cục bộ trên thiết bị</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pinEnabled}
            aria-label="Bật khóa mã PIN 4 số"
            onClick={() => setPinEnabled((v) => !v)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              pinEnabled ? "bg-accent" : "bg-paper-border-strong"
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                pinEnabled ? "translate-x-[22px]" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div>
            <p className="text-sm font-medium text-ink-primary">
              {t("settings.reminders")}
            </p>
            <p className="text-xs text-ink-muted">
              Trước hẹn 24h · Trước sinh nhật 3 ngày
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={emailReminder}
            aria-label="Bật nhắc lịch qua email"
            onClick={() => setEmailReminder((v) => !v)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              emailReminder ? "bg-sage" : "bg-paper-border-strong"
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                emailReminder ? "translate-x-[22px]" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <p className="text-sm font-medium text-ink-primary">
            Xuất dữ liệu (JSON)
          </p>
          <span className="text-xs text-ink-muted">Slice 5</span>
        </div>
      </section>

      <p className="px-1 text-xs leading-relaxed text-ink-muted">
        Tách không gian có 7 ngày suy nghĩ lại và lưu trữ chỉ đọc 30 ngày; luôn
        hỗ trợ xóa tài khoản độc lập.
      </p>
    </div>
  );
}
