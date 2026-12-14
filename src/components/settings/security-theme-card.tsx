"use client";

import { useEffect, useState } from "react";
import { Lock, Palette } from "lucide-react";
import { BackgroundPickerSheet } from "@/components/theme/background-picker";
import { PaletteSwitcher } from "@/components/theme/palette-switcher";
import {
  clearStoredPinRecord,
  createPinRecord,
  isValidPinFormat,
  loadPinRecord,
  savePinRecord,
  setPinSessionUnlocked,
} from "@/lib/domain/pin-lock";

export function SecurityThemeCard() {
  const [pinEnabled, setPinEnabled] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [pinErr, setPinErr] = useState<string | null>(null);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);

  useEffect(() => {
    setPinEnabled(Boolean(loadPinRecord()?.enabled));
  }, []);

  const handleTogglePinSwitch = () => {
    setPinErr(null);
    setPinMsg(null);
    if (pinEnabled) {
      clearStoredPinRecord();
      setPinSessionUnlocked(false);
      setPinEnabled(false);
      setShowPinSetup(false);
      window.dispatchEvent(new Event("smallthing:pin-changed"));
      setPinMsg("Đã tắt khóa mã PIN.");
      return;
    }
    setShowPinSetup((prev) => !prev);
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr(null);
    setPinMsg(null);
    if (!isValidPinFormat(pin1)) {
      setPinErr("Mã PIN cần đúng 4 chữ số.");
      return;
    }
    if (pin1 !== pin2) {
      setPinErr("Hai lần nhập mã PIN chưa khớp.");
      return;
    }
    const record = await createPinRecord(pin1);
    savePinRecord(record);
    setPinSessionUnlocked(true);
    setPinEnabled(true);
    setShowPinSetup(false);
    setPin1("");
    setPin2("");
    window.dispatchEvent(new Event("smallthing:pin-changed"));
    setPinMsg("Đã bật khóa mã PIN 4 số.");
  };

  const handleLockNow = () => {
    setPinSessionUnlocked(false);
    window.dispatchEvent(new Event("smallthing:pin-changed"));
  };

  return (
    <>
      <section
        aria-label="Giao diện và khóa mã PIN"
        className="divide-y divide-border-hairline overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
      >
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Palette className="h-4 w-4 shrink-0 text-accent" />
              <h2 className="truncate text-base font-semibold text-ink-primary">
                Bảng màu & Nền
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setBgPickerOpen(true)}
              className="inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-full bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline"
            >
              Tùy chỉnh chi tiết
            </button>
          </div>

          <PaletteSwitcher />
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-accent" />
              <div>
                <h2 className="text-base font-semibold text-ink-primary">
                  Khóa nhanh mã PIN 4 số
                </h2>
                <p className="text-xs text-ink-secondary">
                  Giữ riêng tư trên thiết bị cá nhân, tự khóa 30 giây nếu nhập sai 5 lần.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={pinEnabled || showPinSetup}
              aria-label="Bật khóa mã PIN 4 số"
              onClick={handleTogglePinSwitch}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                pinEnabled || showPinSetup ? "bg-accent" : "bg-border-strong"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  pinEnabled || showPinSetup ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {showPinSetup && !pinEnabled && (
            <form onSubmit={(e) => void handleSavePin(e)} className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  aria-label="Nhập mã PIN 4 số mới"
                  placeholder="PIN 4 số"
                  value={pin1}
                  onChange={(e) => setPin1(e.target.value)}
                  className="font-mono tabular-nums min-h-[44px] rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  aria-label="Xác nhận mã PIN 4 số"
                  placeholder="Nhập lại PIN"
                  value={pin2}
                  onChange={(e) => setPin2(e.target.value)}
                  className="font-mono tabular-nums min-h-[44px] rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                Lưu mã PIN
              </button>
            </form>
          )}

          {pinEnabled && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleLockNow}
                className="min-h-[40px] rounded-full border border-border-hairline bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink-primary hover:bg-border-hairline"
              >
                Khóa ngay
              </button>
            </div>
          )}

          {pinErr && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {pinErr}
            </p>
          )}
          {pinMsg && (
            <p role="status" className="text-xs font-semibold text-sage">
              {pinMsg}
            </p>
          )}
        </div>
      </section>

      <BackgroundPickerSheet
        open={bgPickerOpen}
        onClose={() => setBgPickerOpen(false)}
      />
    </>
  );
}
