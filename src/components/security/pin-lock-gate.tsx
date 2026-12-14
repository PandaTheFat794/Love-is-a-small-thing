"use client";

import { useEffect, useState } from "react";
import { Delete, LockKeyhole } from "lucide-react";
import {
  clearStoredPinRecord,
  getPinLockoutState,
  isPinSessionUnlocked,
  loadPinRecord,
  recordPinFailure,
  resetPinFailures,
  setPinSessionUnlocked,
  verifyPin,
  type StoredPinRecord,
} from "@/lib/domain/pin-lock";

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinLockGate() {
  const [record, setRecord] = useState<StoredPinRecord | null>(null);
  const [locked, setLocked] = useState(false);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [lockoutSec, setLockoutSec] = useState(0);

  useEffect(() => {
    const syncState = () => {
      const stored = loadPinRecord();
      setRecord(stored);
      setLocked(Boolean(stored?.enabled && !isPinSessionUnlocked()));
      setLockoutSec(getPinLockoutState().remainingSec);
    };

    syncState();
    window.addEventListener("smallthing:pin-changed", syncState);
    return () => {
      window.removeEventListener("smallthing:pin-changed", syncState);
    };
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = window.setInterval(() => {
      const next = getPinLockoutState();
      setLockoutSec(next.remainingSec);
      if (!next.isLocked) {
        setError("");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSec]);

  if (!locked || !record?.enabled) {
    return null;
  }

  const isTemporarilyLocked = lockoutSec > 0;

  const handleDigit = async (digit: string) => {
    if (checking || isTemporarilyLocked || digits.length >= 4) return;
    const next = `${digits}${digit}`;
    setDigits(next);
    setError("");

    if (next.length === 4) {
      setChecking(true);
      const ok = await verifyPin(next, record);
      setChecking(false);
      if (ok) {
        resetPinFailures();
        setPinSessionUnlocked(true);
        setDigits("");
        setLockoutSec(0);
        setLocked(false);
      } else {
        const lockout = recordPinFailure();
        setLockoutSec(lockout.remainingSec);
        setError(
          lockout.isLocked
            ? `Nhập sai quá 5 lần. Thử lại sau ${lockout.remainingSec} giây.`
            : "Mã PIN chưa đúng. Thử lại nhé."
        );
        setDigits("");
      }
    }
  };

  const handleBackspace = () => {
    if (checking || isTemporarilyLocked) return;
    setDigits((prev) => prev.slice(0, -1));
    setError("");
  };

  const handleForgotPin = () => {
    clearStoredPinRecord();
    setLocked(false);
    setDigits("");
    window.dispatchEvent(new Event("smallthing:pin-changed"));
    window.location.href = "/login";
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mở khóa ứng dụng bằng mã PIN 4 số"
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-canvas/95 px-5 backdrop-blur-md"
    >
      <div className="surface-card w-full max-w-xs rounded-[14px] p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <LockKeyhole className="h-5 w-5" />
        </div>

        <h2 className="font-sans text-xl font-semibold text-ink-primary">
          Nhập mã PIN 4 số
        </h2>
        <p className="mt-1 text-xs text-ink-muted">
          Khóa riêng tư trên thiết bị này
        </p>

        <div className="mt-5 flex justify-center gap-3" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`h-3.5 w-3.5 rounded-full border transition-all ${
                idx < digits.length
                  ? "scale-110 border-accent bg-accent"
                  : "border-border-strong bg-surface-card"
              }`}
            />
          ))}
        </div>

        <p
          role={error || isTemporarilyLocked ? "alert" : undefined}
          className={`mt-3 min-h-[18px] text-xs font-medium ${
            error || isTemporarilyLocked ? "text-danger" : "text-transparent select-none"
          }`}
        >
          {isTemporarilyLocked
            ? `Nhập sai quá 5 lần. Thử lại sau ${lockoutSec} giây.`
            : error || "."}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={isTemporarilyLocked}
              onClick={() => void handleDigit(digit)}
              className="flex h-12 items-center justify-center rounded-[10px] border border-border-hairline bg-surface-card text-lg font-semibold text-ink-primary transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            disabled={isTemporarilyLocked}
            onClick={() => void handleDigit("0")}
            className="flex h-12 items-center justify-center rounded-[10px] border border-border-hairline bg-surface-card text-lg font-semibold text-ink-primary transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
          >
            0
          </button>
          <button
            type="button"
            disabled={isTemporarilyLocked}
            aria-label="Xóa một số"
            onClick={handleBackspace}
            className="flex h-12 items-center justify-center rounded-[10px] border border-border-hairline bg-surface-subtle text-ink-secondary transition-colors hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleForgotPin}
          className="mt-5 min-h-[44px] text-xs font-medium text-ink-muted underline-offset-4 hover:text-accent hover:underline"
        >
          Quên mã PIN? Đăng nhập lại
        </button>
      </div>
    </div>
  );
}
