"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  Download,
  HeartHandshake,
  LockKeyhole,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Unlink,
} from "lucide-react";
import {
  BackgroundPickerSheet,
  BackgroundQuickRow,
} from "@/components/theme/background-picker";
import { PaletteSwitcher } from "@/components/theme/palette-switcher";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { generateInviteCode, normalizeInviteCode } from "@/lib/couples/invite";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  getUserSpace,
  joinFirebaseCoupleWithMerge,
  refreshFirebaseInviteCode,
  type UserSpace,
} from "@/lib/firebase/pairing";
import {
  ARCHIVE_RETENTION_DAYS,
  buildPreviewExportPayload,
  cancelCoupleUnpair,
  clearPreviewSafetyState,
  computeUnpairEffectiveIso,
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  deleteMyAccountAndData,
  exportCoupleDataFromCloud,
  finalizeUnpairIfDue,
  getRemainingDays,
  isConfirmPhraseMatch,
  loadPreviewSafetyState,
  requestCoupleUnpair,
  SAFETY_UPDATED_EVENT,
  savePreviewSafetyState,
  triggerJsonDownload,
  UNPAIR_CONFIRM_PHRASE,
  UNPAIR_COOLDOWN_DAYS,
  type PreviewSafetyState,
} from "@/lib/firebase/safety";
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

const INITIAL_INVITE_CODE = "K7M4P9XQ";
const PREVIEW_INVITE_STORAGE_KEY = "smallthing_preview_invite_code";

export function SettingsPreview() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [userSpace, setUserSpace] = useState<UserSpace | null>(null);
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

  const [exportingJson, setExportingJson] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [previewSafety, setPreviewSafety] = useState<PreviewSafetyState>({
    status: "active",
    unpairEffectiveAt: null,
    archiveExpiresAt: null,
  });

  const [dangerOpen, setDangerOpen] = useState(false);
  const [unpairSheetOpen, setUnpairSheetOpen] = useState(false);
  const [unpairConfirmInput, setUnpairConfirmInput] = useState("");
  const [unpairError, setUnpairError] = useState<string | null>(null);
  const [savingUnpair, setSavingUnpair] = useState(false);

  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);

  useEffect(() => {
    const syncPreview = () => {
      setPreviewSafety(loadPreviewSafetyState());
      try {
        const storedCode = window.localStorage.getItem(PREVIEW_INVITE_STORAGE_KEY);
        if (storedCode && normalizeInviteCode(storedCode)) {
          setInviteCode(storedCode);
        } else {
          const fresh = generateInviteCode();
          window.localStorage.setItem(PREVIEW_INVITE_STORAGE_KEY, fresh);
          setInviteCode(fresh);
        }
      } catch {
        // Ignore storage errors
      }
    };
    syncPreview();

    const handleSafetyChanged = () => {
      syncPreview();
      const auth = getFirebaseAuth();
      const currentUser = auth?.currentUser;
      if (currentUser && isFirebaseConfigured()) {
        void getUserSpace(currentUser.uid)
          .then((space) => (space ? finalizeUnpairIfDue(space) : null))
          .then((resolved) => {
            if (resolved) setUserSpace(resolved);
          })
          .catch(() => undefined);
      }
    };

    window.addEventListener(SAFETY_UPDATED_EVENT, handleSafetyChanged);

    const auth = getFirebaseAuth();
    let unsubAuth: (() => void) | undefined;
    if (isFirebaseConfigured() && auth) {
      unsubAuth = onAuthStateChanged(auth, async (user) => {
        setAuthUid(user?.uid ?? null);
        setAuthEmail(user?.email ?? null);
        if (!user) {
          setUserSpace(null);
          return;
        }
        const rawSpace = await getUserSpace(user.uid);
        const resolved = rawSpace ? await finalizeUnpairIfDue(rawSpace) : null;
        setUserSpace(resolved);
        if (resolved?.inviteCode) {
          setInviteCode(resolved.inviteCode);
        }
      });
    }

    return () => {
      window.removeEventListener(SAFETY_UPDATED_EVENT, handleSafetyChanged);
      if (unsubAuth) unsubAuth();
    };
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
      const nextCode = generateInviteCode();
      setInviteCode(nextCode);
      try {
        window.localStorage.setItem(PREVIEW_INVITE_STORAGE_KEY, nextCode);
      } catch {
        // Ignore storage errors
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
      const normalized = normalizeInviteCode(joinCodeInput);
      if (!normalized) {
        setJoinNotice({
          type: "err",
          text: "Mã mời phải gồm đúng 8 ký tự chữ hoặc số.",
        });
        return;
      }
      setJoinNotice({
        type: "ok",
        text: `Đã kiểm tra ghép đôi thành công với mã ${normalized} (chế độ xem trước).`,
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

  const isLiveCloud = Boolean(authUid && userSpace && isFirebaseConfigured());
  const effectiveStatus = isLiveCloud && userSpace
    ? userSpace.coupleStatus
    : previewSafety.status;
  const unpairDaysLeft = getRemainingDays(
    isLiveCloud && userSpace
      ? userSpace.unpairEffectiveAt
      : previewSafety.unpairEffectiveAt
  );
  const archiveDaysLeft = getRemainingDays(
    isLiveCloud && userSpace
      ? userSpace.archiveExpiresAt
      : previewSafety.archiveExpiresAt
  );

  const handleExportJson = async () => {
    setExportingJson(true);
    setExportNotice(null);
    try {
      const payload =
        isLiveCloud && userSpace
          ? await exportCoupleDataFromCloud(userSpace)
          : buildPreviewExportPayload();
      triggerJsonDownload(payload);
      setExportNotice(
        `Đã tải xuống tệp sao lưu dữ liệu (${payload.memories.length} kỷ niệm, ${payload.messages.length} tin nhắn, ${payload.datePlans.length} lịch hẹn).`
      );
    } catch (err) {
      setExportNotice(
        err instanceof Error
          ? err.message
          : "Không thể tải bản sao lưu dữ liệu lúc này."
      );
    } finally {
      setExportingJson(false);
    }
  };

  const handleConfirmUnpair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmPhraseMatch(unpairConfirmInput, UNPAIR_CONFIRM_PHRASE)) {
      setUnpairError(
        `Vui lòng nhập chính xác "${UNPAIR_CONFIRM_PHRASE}" để xác nhận.`
      );
      return;
    }

    setUnpairError(null);
    setSavingUnpair(true);
    try {
      if (isLiveCloud && userSpace && authUid) {
        const { unpairEffectiveAt } = await requestCoupleUnpair(
          userSpace.coupleId,
          authUid
        );
        setUserSpace({
          ...userSpace,
          coupleStatus: "unpair_pending",
          unpairRequestedBy: authUid,
          unpairEffectiveAt,
        });
        window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
      } else {
        savePreviewSafetyState({
          status: "unpair_pending",
          unpairEffectiveAt: computeUnpairEffectiveIso(),
          archiveExpiresAt: null,
        });
      }
      setUnpairConfirmInput("");
      setUnpairSheetOpen(false);
    } catch (err) {
      setUnpairError(
        err instanceof Error ? err.message : "Không thể gửi yêu cầu tách."
      );
    } finally {
      setSavingUnpair(false);
    }
  };

  const handleCancelUnpair = async () => {
    setSavingUnpair(true);
    try {
      if (isLiveCloud && userSpace) {
        await cancelCoupleUnpair(userSpace.coupleId);
        setUserSpace({
          ...userSpace,
          coupleStatus: "active",
          unpairRequestedBy: null,
          unpairEffectiveAt: null,
        });
        window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
      } else {
        clearPreviewSafetyState();
      }
    } finally {
      setSavingUnpair(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !isConfirmPhraseMatch(deleteConfirmInput, DELETE_ACCOUNT_CONFIRM_PHRASE)
    ) {
      setDeleteError(
        `Vui lòng nhập chính xác "${DELETE_ACCOUNT_CONFIRM_PHRASE}" để xác nhận.`
      );
      return;
    }

    setDeleteError(null);
    setDeletingAccount(true);
    try {
      if (authUid && isFirebaseConfigured()) {
        await deleteMyAccountAndData(authUid);
        setAuthUid(null);
        setAuthEmail(null);
        setUserSpace(null);
        setDeleteNotice("Đã xóa tài khoản và dữ liệu cá nhân thành công.");
      } else {
        try {
          for (const key of [
            "smallthing_preview_mine",
            "smallthing_preview_notes",
            "smallthing_preview_partner_avatar",
            "smallthing_chat_messages",
            "smallthing_custom_cover",
            "smallthing_anniversary_date",
          ]) {
            window.localStorage.removeItem(key);
          }
          clearStoredPinRecord();
          setPinSessionUnlocked(false);
          clearPreviewSafetyState();
          window.dispatchEvent(new Event("smallthing:pin-changed"));
        } catch {
          // Ignore storage cleanup errors in restricted preview
        }
        setDeleteNotice("Đã xóa dữ liệu cục bộ trong chế độ xem trước.");
      }
      setDeleteConfirmInput("");
      setDeleteSheetOpen(false);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Không thể xóa tài khoản lúc này."
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            aria-label="Quay lại Không gian"
            className="bento-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-primary transition-colors hover:text-accent"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </Link>
          <h1 className="font-display text-[24px] font-bold tracking-[-0.02em] text-ink-primary">
            {t("settings.title")}
          </h1>
        </div>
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
            Hoặc nhập mã 8 ký tự từ người ấy
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={8}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Ví dụ: K7M4P9XQ"
              className="min-w-0 flex-1 rounded-full border border-paper-border bg-white px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-primary outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={joining || joinCodeInput.trim().length < 8}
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

      {/* Theme Palette & Space Background */}
      <section className="paper-card rounded-[22px] p-4 space-y-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Chủ đề &amp; nền không gian
        </h2>
        <PaletteSwitcher />
        <BackgroundQuickRow onOpenPicker={() => setBgPickerOpen(true)} />
      </section>

      <BackgroundPickerSheet
        open={bgPickerOpen}
        onClose={() => setBgPickerOpen(false)}
      />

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

        <div className="space-y-2 px-4 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink-primary">
                Sao lưu dữ liệu cá nhân
              </p>
              <p className="text-xs text-ink-muted">
                Tải tệp lưu trữ kỷ niệm, sổ tay, tin nhắn &amp; lịch hẹn về máy
              </p>
            </div>
            <button
              type="button"
              disabled={exportingJson}
              onClick={() => void handleExportJson()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-bg px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exportingJson ? "Đang tải..." : "Tải bản sao lưu"}</span>
            </button>
          </div>
          {exportNotice && (
            <p
              role="status"
              className="rounded-xl bg-sage-soft px-3 py-2 text-xs font-medium text-sage"
            >
              {exportNotice}
            </p>
          )}
        </div>
      </section>

      {/* Tucked-away Danger Zone Accordion */}
      <section className="paper-card rounded-[22px]">
        <button
          type="button"
          aria-expanded={dangerOpen}
          onClick={() => setDangerOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-ink-muted" />
            <div>
              <p className="text-sm font-medium text-ink-primary">
                Khu vực nhạy cảm
              </p>
              <p className="text-xs text-ink-muted">
                Tách không gian · Xóa tài khoản
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
              dangerOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {dangerOpen && (
          <div className="space-y-4 border-t border-paper-border px-4 py-4">
            <div className="space-y-2.5">
              <div>
                <p className="text-sm font-semibold text-ink-primary">
                  Tách không gian ({UNPAIR_COOLDOWN_DAYS} ngày suy nghĩ lại)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  Sau {UNPAIR_COOLDOWN_DAYS} ngày không hủy, không gian chuyển
                  sang lưu trữ chỉ đọc {ARCHIVE_RETENTION_DAYS} ngày để hai bạn
                  tải dữ liệu.
                </p>
              </div>

              {effectiveStatus === "unpair_pending" ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-ochre-soft px-3.5 py-2.5 text-xs text-ochre">
                  <span className="font-medium">
                    Còn {unpairDaysLeft} ngày suy nghĩ lại
                  </span>
                  <button
                    type="button"
                    disabled={savingUnpair}
                    onClick={() => void handleCancelUnpair()}
                    className="rounded-full bg-paper-surface px-3 py-1 font-semibold text-ink-primary hover:text-accent disabled:opacity-60"
                  >
                    Hủy yêu cầu tách
                  </button>
                </div>
              ) : effectiveStatus === "archived" ? (
                <p className="rounded-2xl bg-paper-soft px-3.5 py-2.5 text-xs font-medium text-ink-secondary">
                  Không gian đang chỉ đọc · Còn {archiveDaysLeft} ngày lưu trữ.
                </p>
              ) : isLiveCloud && userSpace?.coupleStatus === "solo" ? (
                <p className="text-xs text-ink-muted">
                  Bạn đang ở không gian 1 người nên chưa cần tách ghép đôi.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setUnpairConfirmInput("");
                    setUnpairError(null);
                    setUnpairSheetOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-bg px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  <span>Yêu cầu tách không gian</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5 border-t border-paper-border pt-4">
              <div>
                <p className="text-sm font-semibold text-ink-primary">
                  Xóa tài khoản độc lập
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  Xóa tài khoản đăng nhập và dữ liệu riêng của bạn. Không ảnh
                  hưởng bản lưu trữ của người kia nếu đang ghép đôi.
                </p>
              </div>

              {deleteNotice && (
                <p
                  role="status"
                  className="rounded-xl bg-paper-soft px-3 py-2 text-xs font-medium text-ink-primary"
                >
                  {deleteNotice}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmInput("");
                  setDeleteError(null);
                  setDeleteSheetOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-allergy/30 bg-allergy-soft px-3.5 py-2 text-xs font-semibold text-allergy transition-colors hover:bg-allergy hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa tài khoản của tôi</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <BottomSheet
        open={unpairSheetOpen}
        onClose={() => {
          setUnpairSheetOpen(false);
          setUnpairError(null);
        }}
        title="Tách không gian chung"
      >
        <form
          noValidate
          onSubmit={handleConfirmUnpair}
          className="space-y-3.5 text-xs"
        >
          <p className="leading-relaxed text-ink-secondary">
            Hai bạn vẫn có thể bấm <strong>Hủy tách</strong> bất kỳ lúc nào
            trong <strong>{UNPAIR_COOLDOWN_DAYS} ngày</strong> tới. Sau thời
            gian này, không gian chuyển sang chế độ chỉ đọc trong{" "}
            {ARCHIVE_RETENTION_DAYS} ngày.
          </p>
          <label className="block space-y-1.5">
            <span className="font-medium text-ink-primary">
              Nhập &ldquo;{UNPAIR_CONFIRM_PHRASE}&rdquo; để xác nhận
            </span>
            <input
              type="text"
              value={unpairConfirmInput}
              onChange={(e) => {
                setUnpairConfirmInput(e.target.value);
                if (unpairError) setUnpairError(null);
              }}
              placeholder={UNPAIR_CONFIRM_PHRASE}
              aria-label="Nhập cụm từ xác nhận tách không gian"
              className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>
          {unpairError && (
            <p role="alert" className="font-medium text-accent">
              {unpairError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setUnpairSheetOpen(false);
                setUnpairError(null);
              }}
              className="rounded-full px-3.5 py-2 font-medium text-ink-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingUnpair}
              className="rounded-full bg-accent px-4 py-2 font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {savingUnpair ? "Đang xử lý..." : "Xác nhận tách (7 ngày)"}
            </button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet
        open={deleteSheetOpen}
        onClose={() => {
          setDeleteSheetOpen(false);
          setDeleteError(null);
        }}
        title="Xóa tài khoản độc lập"
      >
        <form
          noValidate
          onSubmit={handleConfirmDeleteAccount}
          className="space-y-3.5 text-xs"
        >
          <p className="leading-relaxed text-ink-secondary">
            Hành động này xóa vĩnh viễn tài khoản đăng nhập, hồ sơ sổ tay, ghi
            chú và kỷ niệm riêng của bạn. Hãy tải bản sao lưu dữ liệu về máy trước khi
            thực hiện.
          </p>
          <label className="block space-y-1.5">
            <span className="font-medium text-ink-primary">
              Nhập &ldquo;{DELETE_ACCOUNT_CONFIRM_PHRASE}&rdquo; để xác nhận
            </span>
            <input
              type="text"
              value={deleteConfirmInput}
              onChange={(e) => {
                setDeleteConfirmInput(e.target.value);
                if (deleteError) setDeleteError(null);
              }}
              placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
              aria-label="Nhập cụm từ xác nhận xóa tài khoản"
              className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>
          {deleteError && (
            <p role="alert" className="font-medium text-accent">
              {deleteError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setDeleteSheetOpen(false);
                setDeleteError(null);
              }}
              className="rounded-full px-3.5 py-2 font-medium text-ink-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={deletingAccount}
              className="rounded-full bg-allergy px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {deletingAccount ? "Đang xóa..." : "Xóa vĩnh viễn tài khoản"}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
