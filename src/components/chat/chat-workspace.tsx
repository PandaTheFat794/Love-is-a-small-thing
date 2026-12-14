"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileAudio, Heart, Image as ImageIcon, Menu, X } from "lucide-react";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatMessageList } from "@/components/chat/chat-message-list";
import { useSpace } from "@/components/providers/space-provider";
import {
  StreakBadge,
  StreakDetailSheet,
  useCoupleStreak,
} from "@/components/streak/streak-sheet";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  countMissYouToday,
  type FirestoreChatMessage,
} from "@/lib/domain/chat";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import type { CoupleStreakState } from "@/lib/domain/streak";
import {
  sendCoupleMessage,
  subscribeCoupleMessages,
} from "@/lib/firebase/chat";
import { loadCoupleHandbooks } from "@/lib/firebase/handbook";
import {
  recordCloudStreakActivity,
  subscribeCoupleStreak,
} from "@/lib/firebase/space-sync";
import {
  PREVIEW_UPDATED_EVENT,
  incrementPreviewMissYou,
  loadPreviewMessages,
  loadPreviewMissYouCount,
  loadPreviewPartnerAvatar,
  recordPreviewStreakActivity,
  savePreviewMessages,
} from "@/lib/preview/store";

const ONLINE_WINDOW_MS = 15 * 60 * 1000;

export function ChatWorkspace() {
  const { mode, space, coupleStatus, viewerProfile, partnerName } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [messages, setMessages] = useState<FirestoreChatMessage[]>([]);
  const [cloudStreak, setCloudStreak] = useState<CoupleStreakState | null>(null);
  const [previewMissCount, setPreviewMissCount] = useState(0);
  const [partnerAvatarUrl, setPartnerAvatarUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [streakOpen, setStreakOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<"photos" | "files">("photos");
  const [previewPhoto, setPreviewPhoto] = useState<FirestoreChatMessage | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const streak = useCoupleStreak(cloudStreak);

  const syncPreview = useCallback(() => {
    setMessages(loadPreviewMessages());
    setPreviewMissCount(loadPreviewMissYouCount());
    setPartnerAvatarUrl(loadPreviewPartnerAvatar() || null);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (mode === "loading") return;
    if (mode === "preview") {
      syncPreview();
      window.addEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
      return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
    }
    if (!space) {
      setMessages([]);
      setPartnerAvatarUrl(null);
      return;
    }

    let cancelled = false;
    void loadCoupleHandbooks(
      space.coupleId,
      viewerProfile.uid,
      viewerProfile.displayName
    )
      .then((res) => {
        if (!cancelled) {
          setPartnerAvatarUrl(res.partner?.avatarDataUrl ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setPartnerAvatarUrl(null);
      });

    const unsubMsgs = subscribeCoupleMessages(
      space.coupleId,
      (list) => {
        setMessages(list);
      },
      (err) => setError(err.message)
    );
    const unsubStreak = subscribeCoupleStreak(
      space.coupleId,
      viewerProfile.uid,
      (s) => setCloudStreak(s),
      (err) => setError(err.message)
    );
    return () => {
      cancelled = true;
      unsubMsgs();
      unsubStreak();
    };
  }, [mode, space, syncPreview, viewerProfile.displayName, viewerProfile.uid]);

  const missYouToday = useMemo(
    () =>
      mode === "preview"
        ? previewMissCount
        : countMissYouToday(messages, viewerProfile.uid),
    [messages, mode, previewMissCount, viewerProfile.uid]
  );

  const sharedPhotos = useMemo(
    () => messages.filter((m) => m.type === "photo" && Boolean(m.photoUrl)),
    [messages]
  );

  const sharedFiles = useMemo(
    () => messages.filter((m) => m.type === "audio" && Boolean(m.audioUrl)),
    [messages]
  );

  const isPartnerOnline = useMemo(() => {
    if (mode === "preview") return true;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i]!;
      if (msg.senderId !== viewerProfile.uid) {
        return nowMs - msg.createdAtMs <= ONLINE_WINDOW_MS;
      }
    }
    return false;
  }, [messages, mode, nowMs, viewerProfile.uid]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  };

  const handleMissYou = async () => {
    if (readOnly) return;
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await sendCoupleMessage(
          space.coupleId,
          viewerProfile.uid,
          viewerProfile.displayName,
          { type: "miss_you", content: "Đang nhớ bạn" }
        );
        await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      } else {
        setPreviewMissCount(incrementPreviewMissYou());
        recordPreviewStreakActivity();
      }
      showToast(`Đã gửi tín hiệu nhớ ${partnerName}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không gửi được nhịp nhớ lúc này."
      );
    }
  };

  const appendPreviewMessage = (partial: Omit<FirestoreChatMessage, "id" | "senderId" | "senderName" | "timeLabel" | "createdAtMs">) => {
    const now = new Date();
    const item: FirestoreChatMessage = {
      id: `preview-msg-${Date.now()}`,
      senderId: viewerProfile.uid,
      senderName: viewerProfile.displayName,
      ...partial,
      timeLabel: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
      createdAtMs: now.getTime(),
    };
    savePreviewMessages([...messages, item]);
    recordPreviewStreakActivity();
  };

  const handleSendText = async (content: string) => {
    if (mode === "cloud" && space) {
      await sendCoupleMessage(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        { type: "text", content }
      );
      await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      return;
    }
    appendPreviewMessage({ type: "text", content });
  };

  const handleSendPhoto = async (photoUrl: string, caption: string) => {
    if (mode === "cloud" && space) {
      await sendCoupleMessage(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        { type: "photo", content: caption, photoUrl }
      );
      await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      return;
    }
    appendPreviewMessage({ type: "photo", content: caption, photoUrl });
  };

  const handleSendAudio = async (audioUrl: string, durationSec: number) => {
    if (mode === "cloud" && space) {
      await sendCoupleMessage(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        {
          type: "audio",
          content: "Tin nhắn thoại",
          audioUrl,
          audioDurationSec: durationSec,
        }
      );
      await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      return;
    }
    appendPreviewMessage({
      type: "audio",
      content: "Tin nhắn thoại",
      audioUrl,
      audioDurationSec: durationSec,
    });
  };

  if (mode === "loading") {
    return (
      <div
        aria-label="Đang tải cuộc trò chuyện"
        className="h-[72dvh] animate-pulse rounded-[26px] bg-surface-subtle"
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-[20px] border border-danger/25 bg-danger-soft px-4 py-2.5 text-xs text-danger"
        >
          {error}
        </p>
      )}

      {toast && (
        <p
          role="status"
          className="rounded-[20px] border border-border-hairline bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent-ink"
        >
          {toast}
        </p>
      )}

      <section
        aria-label="Khung nhắn tin hai người"
        className="flex h-[calc(100dvh-148px)] min-h-[480px] flex-col overflow-hidden rounded-[26px] border border-border-hairline bg-surface-card shadow-[0_8px_28px_rgba(17,24,39,0.06)]"
      >
        <header className="flex items-center justify-between gap-2 border-b border-border-hairline px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="Quay lại Không gian"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="relative h-10 w-10 shrink-0">
              {partnerAvatarUrl ? (
                <img
                  src={partnerAvatarUrl}
                  alt={partnerName}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-full bg-surface-subtle text-sm font-bold text-ink-secondary">
                  {partnerName.trim().charAt(0).toUpperCase() || "M"}
                </span>
              )}
              <span
                aria-label={isPartnerOnline ? "Đang hoạt động" : "Ngoại tuyến"}
                className={`absolute right-0 bottom-0 h-3 w-3 rounded-full ring-2 ring-surface-card ${
                  isPartnerOnline ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold leading-tight text-ink-primary">
                {partnerName}
              </h1>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-ink-secondary">
                {isPartnerOnline ? "Đang hoạt động" : "Ngoại tuyến"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={readOnly}
              onClick={() => void handleMissYou()}
              aria-label="Gửi nhịp nhớ bạn"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Heart className="h-3.5 w-3.5 fill-current" />
              <span className="font-mono tabular-nums">{missYouToday}</span>
            </button>

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              aria-label="Thông tin cuộc trò chuyện"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
            >
              <Menu className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        </header>

        <ChatMessageList messages={messages} viewerUid={viewerProfile.uid} />

        <ChatComposer
          partnerName={partnerName}
          readOnly={readOnly}
          onSendText={handleSendText}
          onSendPhoto={handleSendPhoto}
          onSendAudio={handleSendAudio}
        />
      </section>

      <BottomSheet
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Thông tin cuộc trò chuyện"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-[20px] bg-surface-subtle/75 p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative h-11 w-11 shrink-0">
                {partnerAvatarUrl ? (
                  <img
                    src={partnerAvatarUrl}
                    alt={partnerName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-surface-card text-sm font-bold text-ink-secondary">
                    {partnerName.trim().charAt(0).toUpperCase() || "M"}
                  </span>
                )}
                <span
                  className={`absolute right-0 bottom-0 h-3 w-3 rounded-full ring-2 ring-surface-card ${
                    isPartnerOnline ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">
                  {partnerName}
                </p>
                <p className="text-xs text-ink-secondary">
                  {isPartnerOnline ? "Đang hoạt động" : "Ngoại tuyến"} · Nhịp nhớ:{" "}
                  {missYouToday}
                </p>
              </div>
            </div>

            <StreakBadge
              compact
              days={streak.days}
              isActiveToday={streak.isActiveToday}
              isBroken={streak.isBroken}
              onClick={() => {
                setInfoOpen(false);
                setStreakOpen(true);
              }}
            />
          </div>

          <div
            role="tablist"
            aria-label="Kho lưu trữ cuộc trò chuyện"
            className="grid grid-cols-2 gap-1 rounded-full bg-surface-subtle p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={infoTab === "photos"}
              onClick={() => setInfoTab("photos")}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                infoTab === "photos"
                  ? "bg-surface-card text-ink-primary shadow-sm"
                  : "text-ink-secondary"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Ảnh ({sharedPhotos.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={infoTab === "files"}
              onClick={() => setInfoTab("files")}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                infoTab === "files"
                  ? "bg-surface-card text-ink-primary shadow-sm"
                  : "text-ink-secondary"
              }`}
            >
              <FileAudio className="h-3.5 w-3.5" />
              <span>Tệp &amp; Ghi âm ({sharedFiles.length})</span>
            </button>
          </div>

          {infoTab === "photos" ? (
            sharedPhotos.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-secondary">
                Chưa có tấm ảnh nào được gửi trong cuộc trò chuyện.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {sharedPhotos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewPhoto(p)}
                    aria-label={p.content || "Xem ảnh đã gửi"}
                    className="aspect-square overflow-hidden rounded-[14px] bg-surface-subtle"
                  >
                    <img
                      src={p.photoUrl}
                      alt={p.content || "Ảnh đã gửi"}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )
          ) : sharedFiles.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-secondary">
              Chưa có tệp hoặc ghi âm nào trong cuộc trò chuyện.
            </p>
          ) : (
            <ul className="space-y-2">
              {sharedFiles.map((f) => (
                <li
                  key={f.id}
                  className="space-y-1.5 rounded-[16px] border border-border-hairline bg-surface-subtle/50 p-3"
                >
                  <div className="flex items-center justify-between text-xs text-ink-secondary">
                    <span className="font-semibold text-ink-primary">
                      {f.senderName}
                    </span>
                    <span className="tabular-nums">{f.timeLabel}</span>
                  </div>
                  {f.audioUrl && (
                    <audio controls src={f.audioUrl} className="h-9 w-full" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </BottomSheet>

      {previewPhoto && previewPhoto.photoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh đã gửi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative w-full max-w-md space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Đóng ảnh"
              onClick={() => setPreviewPhoto(null)}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={previewPhoto.photoUrl}
              alt={previewPhoto.content || "Ảnh trong cuộc trò chuyện"}
              className="max-h-[75dvh] w-full rounded-[20px] object-contain"
            />
            {previewPhoto.content && (
              <p className="text-center text-xs text-white/85">
                {previewPhoto.content}
              </p>
            )}
          </div>
        </div>
      )}

      <StreakDetailSheet
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        partnerName={partnerName}
        cloudStreak={cloudStreak}
        coupleId={space?.coupleId ?? null}
        authUid={mode === "cloud" ? viewerProfile.uid : null}
        readOnly={readOnly}
      />
    </div>
  );
}
