"use client";

import { useEffect, useState } from "react";
import { Delete, LockKeyhole } from "lucide-react";
import {
  clearStoredPinRecord,
  isPinSessionUnlocked,
  loadStoredPinRecord,
  setPinSessionUnlocked,
  verifyPin,
  type StoredPinRecord,
} from "@/lib/security/pin-lock";

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinLockGate({
  supabaseConfigured,
}: {
  supabaseConfigured?: boolean;
}) {
  const [record, setRecord] = useState<StoredPinRecord | null>(null);
  const [locked, setLocked] = useState(false);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const syncState = () => {
      const stored = loadStoredPinRecord();
      setRecord(stored);
      setLocked(Boolean(stored?.enabled && !isPinSessionUnlocked()));
    };

    syncState();
    window.addEventListener("smallthing:pin-changed", syncState);
    return () => {
      window.removeEventListener("smallthing:pin-changed", syncState);
    };
  }, []);

  if (!locked || !record?.enabled) {
    return null;
  }

  const handleDigit = async (digit: string) => {
    if (checking || digits.length >= 4) return;
    const next = `${digits}${digit}`;
    setDigits(next);
    setError("");

    if (next.length === 4) {
      setChecking(true);
      const ok = await verifyPin(next, record);
      setChecking(false);
      if (ok) {
        setPinSessionUnlocked(true);
        setDigits("");
        setLocked(false);
      } else {
        setError("Mã PIN chưa đúng. Thử lại nhé.");
        setDigits("");
      }
    }
  };

  const handleBackspace = () => {
    if (checking) return;
    setDigits((prev) => prev.slice(0, -1));
    setError("");
  };

  const handleForgotPin = () => {
    clearStoredPinRecord();
    setLocked(false);
    setDigits("");
    window.dispatchEvent(new Event("smallthing:pin-changed"));
    if (supabaseConfigured) {
      window.location.href = "/login";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mở khóa ứng dụng bằng mã PIN 4 số"
      className="fixed inset-0 z-50 flex items-center justify-center bg-paper-bg/95 px-5 backdrop-blur-md"
    >
      <div className="paper-card w-full max-w-xs rounded-[28px] p-6 text-center shadow-xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/12 text-accent">
          <LockKeyhole className="h-5 w-5" />
        </div>

        <h2 className="font-serif text-xl font-semibold text-ink-primary">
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
                  : "border-paper-border-strong bg-white"
              }`}
            />
          ))}
        </div>

        {error ? (
          <p className="mt-3 text-xs font-medium text-accent">{error}</p>
        ) : (
          <p className="mt-3 text-xs text-transparent select-none">.</p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => void handleDigit(digit)}
              className="flex h-12 items-center justify-center rounded-2xl border border-paper-border bg-white text-lg font-semibold text-ink-primary transition-colors hover:border-accent hover:text-accent active:scale-95"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => void handleDigit("0")}
            className="flex h-12 items-center justify-center rounded-2xl border border-paper-border bg-white text-lg font-semibold text-ink-primary transition-colors hover:border-accent hover:text-accent active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            aria-label="Xóa một số"
            onClick={handleBackspace}
            className="flex h-12 items-center justify-center rounded-2xl border border-paper-border bg-paper-soft text-ink-secondary transition-colors hover:text-ink-primary active:scale-95"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleForgotPin}
          className="mt-5 text-xs font-medium text-ink-muted underline-offset-4 hover:text-accent hover:underline"
        >
          Quên mã PIN? Đăng nhập lại
        </button>
      </div>
    </div>
  );
}
