"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Check,
  Copy,
  HeartHandshake,
  LockKeyhole,
  LogIn,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { PaletteSwitcher } from "@/components/theme/palette-switcher";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  getUserSpace,
  joinFirebaseCoupleWithMerge,
  refreshFirebaseInviteCode,
} from "@/lib/firebase/pairing";
import { t } from "@/lib/i18n";
import {
  clearStoredPinRecord,
  createPinRecord,
  isValidPinFormat,
  loadStoredPinRecord,
  saveStoredPinRecord,
  setPinSessionUnlocked,
  verifyPin,
} from "@/lib/security/pin-lock";

const INITIAL_INVITE_CODE = "LOVE7A";

export function SettingsPreview() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState(INITIAL_INVITE_CODE);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [refreshingCode, setRefreshingCode] = useState(false);

  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinNotice, setJoinNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinMode, setPinMode] = useState<"idle" | "setup" | "disable">("idle");
  const [pinInput, setPinInput] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  const [emailReminder, setEmailReminder] = useState(true);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUid(user?.uid ?? null);
      setAuthEmail(user?.email ?? null);
      if (user) {
        const space = await getUserSpace(user.uid);
        if (space?.inviteCode) {
          setInviteCode(space.inviteCode);
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const syncPin = () => {
      const record = loadStoredPinRecord();
      setPinEnabled(Boolean(record?.enabled));
    };
    syncPin();
    window.addEventListener("smallthing:pin-changed", syncPin);
    return () => {
      window.removeEventListener("smallthing:pin-changed", syncPin);
    };
  }, []);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(inviteCode);
    } catch {
      // Fallback for non-HTTPS preview environments
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/invite/${inviteCode}`
        : `/invite/${inviteCode}`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Ignore clipboard errors
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleRefreshCode = async () => {
    setRefreshingCode(true);
    try {
      if (authUid && isFirebaseConfigured()) {
        const refreshed = await refreshFirebaseInviteCode(authUid);
        setInviteCode(refreshed.inviteCode);
        return;
      }
      const res = await fetch("/api/couples/invite", { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { inviteCode?: string };
        if (data.inviteCode) {
          setInviteCode(data.inviteCode);
        }
      }
    } finally {
      setRefreshingCode(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinNotice(null);
    setJoining(true);
    try {
      if (authUid && isFirebaseConfigured()) {
        await joinFirebaseCoupleWithMerge(authUid, joinCodeInput);
        setJoinNotice({
          type: "ok",
          text: "Ghép đôi thành công! Hai bạn đã vào chung một không gian.",
        });
        setJoinCodeInput("");
        return;
      }
      const res = await fetch("/api/couples/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: joinCodeInput }),
      });
      const data = (await res.json()) as { error?: string; mode?: string };
      if (!res.ok) {
        setJoinNotice({
          type: "err",
          text: data.error ?? "Không thể ghép đôi với mã này.",
        });
        return;
      }
      setJoinNotice({
        type: "ok",
        text:
          data.mode === "preview"
            ? `Đã kiểm tra ghép đôi thành công với mã ${joinCodeInput.trim().toUpperCase()} (chế độ xem trước).`
            : "Ghép đôi thành công! Hai bạn đã vào chung một không gian.",
      });
      setJoinCodeInput("");
    } catch (err) {
      setJoinNotice({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Lỗi kết nối. Vui lòng thử lại.",
      });
    } finally {
      setJoining(false);
    }
  };

  const handlePinSwitchClick = () => {
    setPinMessage(null);
    setPinInput("");
    setPinConfirm("");
    if (pinEnabled) {
      setPinMode((prev) => (prev === "disable" ? "idle" : "disable"));
    } else {
      setPinMode((prev) => (prev === "setup" ? "idle" : "setup"));
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMessage(null);
    if (!isValidPinFormat(pinInput)) {
      setPinMessage("Mã PIN phải gồm đúng 4 chữ số.");
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinMessage("Hai lần nhập mã PIN chưa khớp.");
      return;
    }
    const record = await createPinRecord(pinInput);
    saveStoredPinRecord(record);
    setPinSessionUnlocked(true);
    setPinEnabled(true);
    setPinMode("idle");
    setPinInput("");
    setPinConfirm("");
    window.dispatchEvent(new Event("smallthing:pin-changed"));
  };

  const handleDisablePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMessage(null);
    const stored = loadStoredPinRecord();
    if (!stored) {
      clearStoredPinRecord();
      setPinEnabled(false);
      setPinMode("idle");
      return;
    }
    const ok = await verifyPin(pinInput, stored);
    if (!ok) {
      setPinMessage("Mã PIN hiện tại chưa đúng.");
      return;
    }
    clearStoredPinRecord();
    setPinEnabled(false);
    setPinMode("idle");
    setPinInput("");
    window.dispatchEvent(new Event("smallthing:pin-changed"));
  };

  const handleLockNow = () => {
    setPinSessionUnlocked(false);
    window.dispatchEvent(new Event("smallthing:pin-changed"));
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("settings.title")}
        </h1>
        {authUid ? (
          <button
            type="button"
            onClick={() => {
              const auth = getFirebaseAuth();
              if (auth) void signOut(auth);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-white px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent"
            title={authEmail ?? undefined}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-white px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Tài khoản</span>
          </Link>
        )}
      </header>

      {/* Pairing Row */}
      <section className="paper-card rounded-[22px] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink-primary">
              {t("settings.pairing")}
            </h2>
            <p className="tabular-nums font-serif text-xl font-semibold tracking-[0.16em] text-ink-primary">
              {inviteCode}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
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
            <button
              type="button"
              aria-label="Tạo mã mời mới"
              disabled={refreshingCode}
              onClick={() => void handleRefreshCode()}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-paper-border-strong bg-paper-bg text-ink-secondary transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingCode ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl bg-paper-soft px-3 py-2 text-xs">
          <span className="truncate text-ink-secondary">
            Link mời: /invite/{inviteCode}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="shrink-0 font-medium text-accent hover:underline"
          >
            {copiedLink ? "Đã chép link" : "Chép link"}
          </button>
        </div>

        <form
          noValidate
          onSubmit={handleJoinSubmit}
          className="space-y-2 border-t border-paper-border pt-3"
        >
          <label className="block text-xs font-medium text-ink-secondary">
            Hoặc nhập mã 6 ký tự từ người ấy
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Ví dụ: LOVE7A"
              className="min-w-0 flex-1 rounded-full border border-paper-border bg-white px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-primary outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={joining || joinCodeInput.trim().length < 6}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>{joining ? "Đang ghép..." : "Ghép đôi"}</span>
            </button>
          </div>
          {joinNotice && (
            <p
              className={`text-xs font-medium ${
                joinNotice.type === "ok" ? "text-sage" : "text-accent"
              }`}
            >
              {joinNotice.text}
            </p>
          )}
        </form>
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
        <div className="px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink-primary">
                {t("settings.pinLock")}
              </p>
              <p className="text-xs text-ink-muted">
                {pinEnabled
                  ? "Đang bật · Mã hóa cục bộ trên thiết bị"
                  : "Khóa cục bộ trên thiết bị"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {pinEnabled && (
                <button
                  type="button"
                  onClick={handleLockNow}
                  className="inline-flex items-center gap-1 rounded-full border border-paper-border-strong bg-paper-bg px-2.5 py-1 text-[11px] font-medium text-ink-primary hover:border-accent hover:text-accent"
                >
                  <LockKeyhole className="h-3 w-3" />
                  <span>Khóa ngay</span>
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={pinEnabled}
                aria-label="Bật khóa mã PIN 4 số"
                onClick={handlePinSwitchClick}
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
          </div>

          {pinMode === "setup" && (
            <form
              noValidate
              onSubmit={handleSaveNewPin}
              className="space-y-2 rounded-2xl bg-paper-soft p-3"
            >
              <p className="text-xs font-medium text-ink-primary">
                Tạo mã PIN 4 số mới
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="Nhập 4 số"
                  aria-label="Nhập mã PIN 4 số mới"
                  className="rounded-xl border border-paper-border bg-white px-3 py-2 text-center text-sm tracking-[0.2em] outline-none focus:border-accent"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinConfirm}
                  onChange={(e) =>
                    setPinConfirm(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Nhập lại"
                  aria-label="Xác nhận mã PIN 4 số"
                  className="rounded-xl border border-paper-border bg-white px-3 py-2 text-center text-sm tracking-[0.2em] outline-none focus:border-accent"
                />
              </div>
              {pinMessage && (
                <p className="text-xs font-medium text-accent">{pinMessage}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinMode("idle")}
                  className="rounded-full px-3 py-1.5 text-xs text-ink-muted hover:text-ink-primary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Lưu mã PIN
                </button>
              </div>
            </form>
          )}

          {pinMode === "disable" && (
            <form
              noValidate
              onSubmit={handleDisablePin}
              className="space-y-2 rounded-2xl bg-paper-soft p-3"
            >
              <p className="text-xs font-medium text-ink-primary">
                Nhập mã PIN hiện tại để tắt khóa
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="4 số hiện tại"
                  aria-label="Nhập mã PIN hiện tại"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-white px-3 py-2 text-center text-sm tracking-[0.2em] outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Tắt khóa
                </button>
              </div>
              {pinMessage && (
                <p className="text-xs font-medium text-accent">{pinMessage}</p>
              )}
            </form>
          )}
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
