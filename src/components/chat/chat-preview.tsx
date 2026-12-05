"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  Camera,
  ChevronLeft,
  Heart,
  Mic,
  Phone,
  Send,
  Video,
  X,
} from "lucide-react";
import { CallOverlay, type CallMode } from "@/components/chat/call-overlay";
import {
  StreakBadge,
  StreakDetailSheet,
  useCoupleStreak,
} from "@/components/streak/streak-sheet";
import {
  appendMessage,
  CHAT_UPDATED_EVENT,
  getMissYouCountToday,
  INITIAL_CHAT_MESSAGES,
  loadMessages,
  sendMissYouPulse,
  type CoupleMessage,
} from "@/lib/chat/preview-store";
import {
  countMissYouToday,
  sendCoupleMessage,
  subscribeCoupleMessages,
} from "@/lib/firebase/chat";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";
import {
  recordCloudStreakActivity,
  subscribeCoupleStreak,
} from "@/lib/firebase/space-sync";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";
import {
  recordMyStreakActivity,
  type CoupleStreakState,
} from "@/lib/streak/daily-streak";

export function ChatPreview() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CoupleMessage[]>(
    INITIAL_CHAT_MESSAGES
  );
  const [draft, setDraft] = useState("");
  const [missYouCount, setMissYouCount] = useState(0);
  const [missToast, setMissToast] = useState(false);
  const [callMode, setCallMode] = useState<CallMode>(null);
  const [cloudStreak, setCloudStreak] = useState<CoupleStreakState | null>(null);
  const [streakOpen, setStreakOpen] = useState(false);

  const streak = useCoupleStreak(authUid && coupleId ? cloudStreak : null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelRecordRef = useRef(false);
  const recordSecRef = useRef(0);

  const isLiveCloud = Boolean(authUid && coupleId);

  // Preview fallback sync when signed out
  useEffect(() => {
    if (isLiveCloud) return;
    const sync = () => {
      setMessages(loadMessages());
      setMissYouCount(getMissYouCountToday());
    };
    sync();
    window.addEventListener(CHAT_UPDATED_EVENT, sync);
    return () => window.removeEventListener(CHAT_UPDATED_EVENT, sync);
  }, [isLiveCloud]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (recordStreamRef.current) {
        recordStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  // Real-time Firestore messages listener when signed in
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    let unsubMessages: (() => void) | null = null;
    let unsubStreak: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubMessages) {
        unsubMessages();
        unsubMessages = null;
      }
      if (unsubStreak) {
        unsubStreak();
        unsubStreak = null;
      }

      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        setCloudStreak(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);

      unsubStreak = subscribeCoupleStreak(
        space.coupleId,
        user.uid,
        setCloudStreak
      );
      unsubMessages = subscribeCoupleMessages(space.coupleId, (cloudList) => {
        setMissYouCount(countMissYouToday(cloudList, user.uid));
        setMessages(
          cloudList.map((m) => ({
            id: m.id,
            sender: m.senderId === user.uid ? "me" : "partner",
            type: m.type,
            content: m.content,
            photoUrl: m.photoUrl,
            audioUrl: m.audioUrl,
            audioDurationSec: m.audioDurationSec,
            timeLabel: m.timeLabel,
            createdAt: m.createdAtMs,
          }))
        );
      });
    });

    return () => {
      unsubAuth();
      if (unsubMessages) unsubMessages();
      if (unsubStreak) unsubStreak();
    };
  }, []);

  const visibleMessages = messages.filter((msg) => msg.type !== "miss_you");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [visibleMessages.length]);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setDraft("");
    recordMyStreakActivity();

    if (isLiveCloud && coupleId && authUid) {
      await Promise.all([
        sendCoupleMessage(coupleId, authUid, authName, {
          type: "text",
          content: trimmed,
        }),
        recordCloudStreakActivity(coupleId, authUid),
      ]);
      return;
    }

    setMessages(
      appendMessage({
        sender: "me",
        type: "text",
        content: trimmed,
      })
    );
  };

  const handleSendPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 720, 0.78);
      recordMyStreakActivity();
      if (isLiveCloud && coupleId && authUid) {
        await Promise.all([
          sendCoupleMessage(coupleId, authUid, authName, {
            type: "photo",
            content: "Vừa gửi một ảnh",
            photoUrl: dataUrl,
          }),
          recordCloudStreakActivity(coupleId, authUid),
        ]);
      } else {
        setMessages(
          appendMessage({
            sender: "me",
            type: "photo",
            content: "Vừa gửi một ảnh",
            photoUrl: dataUrl,
          })
        );
      }
    } catch {
      // Ignore invalid image files
    } finally {
      e.target.value = "";
    }
  };

  const triggerMissToast = () => {
    setMissToast(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setMissToast(false), 2500);
  };

  const handleQuickMissYou = async () => {
    triggerMissToast();
    recordMyStreakActivity();
    if (isLiveCloud && coupleId && authUid) {
      await Promise.all([
        sendCoupleMessage(coupleId, authUid, authName, {
          type: "miss_you",
          content: `${authName} vừa gửi tín hiệu · Đang nhớ bạn`,
        }),
        recordCloudStreakActivity(coupleId, authUid),
      ]);
      return;
    }
    sendMissYouPulse("Bạn");
    setMissYouCount(getMissYouCountToday());
  };

  const stopRecordResources = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recordStreamRef.current) {
      recordStreamRef.current.getTracks().forEach((tr) => tr.stop());
      recordStreamRef.current = null;
    }
    setIsRecording(false);
  };

  const handleStartRecording = async () => {
    setVoiceError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError("Trình duyệt chưa hỗ trợ ghi âm trực tiếp.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordStreamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      cancelRecordRef.current = false;
      recordSecRef.current = 0;
      setRecordSec(0);
      setIsRecording(true);

      recordTimerRef.current = window.setInterval(() => {
        recordSecRef.current += 1;
        setRecordSec(recordSecRef.current);
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const wasCancelled = cancelRecordRef.current;
        const duration = Math.max(1, recordSecRef.current);
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stopRecordResources();
        if (wasCancelled || blob.size === 0) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = typeof reader.result === "string" ? reader.result : "";
          if (!dataUrl) return;

          const label = `Tin nhắn thoại · 0:${String(duration).padStart(2, "0")}`;
          recordMyStreakActivity();
          if (isLiveCloud && coupleId && authUid) {
            if (dataUrl.length > 255_000) {
              setVoiceError("Đoạn ghi âm hơi dài, bạn thử thu ngắn hơn nhé.");
              return;
            }
            await Promise.all([
              sendCoupleMessage(coupleId, authUid, authName, {
                type: "audio",
                content: label,
                audioUrl: dataUrl,
                audioDurationSec: duration,
              }),
              recordCloudStreakActivity(coupleId, authUid),
            ]);
          } else {
            setMessages(
              appendMessage({
                sender: "me",
                type: "audio",
                content: label,
                audioUrl: dataUrl,
                audioDurationSec: duration,
              })
            );
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
    } catch {
      stopRecordResources();
      setVoiceError("Không thể truy cập micro để ghi âm.");
    }
  };

  const handleFinishRecording = (cancel: boolean) => {
    cancelRecordRef.current = cancel;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      stopRecordResources();
    }
  };

  const partnerName = isLiveCloud ? "Không gian trò chuyện" : "Minh Anh";

  return (
    <div className="relative flex min-h-[calc(100dvh-2.5rem)] flex-col justify-between gap-4">
      {/* Full-screen Intimate Chat Header */}
      <header className="bento-tile flex items-center justify-between gap-2 rounded-[22px] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Quay lại Không gian"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-soft text-ink-primary transition-colors hover:text-accent"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </Link>
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-paper-border">
            <Image
              src="/images/demo/avatar-partner.jpg"
              alt="Minh Anh"
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display flex items-center gap-1.5 text-[16px] font-bold leading-tight text-ink-primary">
              <span className="truncate">{partnerName}</span>
              <span
                aria-label="Đang trực tuyến"
                className="h-2 w-2 shrink-0 rounded-full bg-sage"
              />
            </h1>
            <p className="truncate text-[11px] font-medium text-ink-secondary">
              {isLiveCloud ? "Đồng bộ trực tiếp" : "Đang bên bạn · 318 ngày"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <StreakBadge
            days={streak.days}
            isActiveToday={streak.isActiveToday}
            isBroken={streak.isBroken}
            onClick={() => setStreakOpen(true)}
            compact
          />
          <button
            type="button"
            onClick={() => void handleQuickMissYou()}
            aria-label="Gửi nhịp nhớ bạn"
            className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1.5 text-xs font-semibold text-accent-ink transition-transform active:scale-95 hover:bg-accent hover:text-white"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span>Nhớ bạn</span>
            {missYouCount > 0 && (
              <span className="tabular-nums rounded-full bg-white/85 px-1.5 py-0.5 text-[10px] leading-none text-accent">
                {missYouCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCallMode("audio")}
            aria-label="Gọi thoại"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-soft text-ink-primary transition-colors hover:text-accent"
          >
            <Phone className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setCallMode("video")}
            aria-label="Gọi video"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-soft text-ink-primary transition-colors hover:text-accent"
          >
            <Video className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {missToast && (
        <div
          role="status"
          className="pointer-events-none mx-auto flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent-ink shadow-sm"
        >
          <Heart className="h-3.5 w-3.5 fill-current text-accent" />
          <span>Đã gửi tín hiệu nhớ {isLiveCloud ? "người ấy" : "Minh Anh"}</span>
        </div>
      )}

      {/* Message Thread */}
      <div className="flex-1 space-y-3 overflow-y-auto px-0.5 py-1">
        {visibleMessages.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            Chưa có tin nhắn nào. Hãy gửi lời chào hoặc bấm &ldquo;Nhớ bạn&rdquo;!
          </p>
        ) : (
          visibleMessages.map((msg) => {
            const isMe = msg.sender === "me";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isMe ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[80%] overflow-hidden rounded-[20px] px-3.5 py-2.5 text-sm leading-relaxed ${
                    isMe
                      ? "rounded-br-md bg-accent text-white"
                      : "rounded-bl-md border border-paper-border bg-paper-surface text-ink-primary"
                  }`}
                >
                  {msg.type === "photo" && msg.photoUrl && (
                    <div className="relative mb-2 aspect-[4/3] w-52 overflow-hidden rounded-xl bg-paper-soft">
                      <Image
                        src={msg.photoUrl}
                        alt={msg.content}
                        fill
                        sizes="208px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  {msg.type === "audio" && msg.audioUrl ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium">{msg.content}</p>
                      <audio
                        controls
                        src={msg.audioUrl}
                        className="h-9 w-48 max-w-full"
                      />
                    </div>
                  ) : (
                    <p>{msg.content}</p>
                  )}
                </div>
                <span className="tabular-nums mt-1 px-1 text-[10px] text-ink-muted">
                  {msg.timeLabel}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="space-y-1.5">
        {voiceError && (
          <p role="alert" className="px-2 text-[11px] font-medium text-accent">
            {voiceError}
          </p>
        )}

        {/* Composer Bar / Voice Recorder */}
        {isRecording ? (
          <div className="bento-tile flex items-center justify-between gap-2 rounded-full p-1.5 pl-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-accent">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
              <span className="tabular-nums">
                Đang ghi âm · 0:{String(recordSec).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleFinishRecording(true)}
                aria-label="Hủy ghi âm"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-paper-soft text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleFinishRecording(false)}
                aria-label="Gửi tin nhắn thoại"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white hover:bg-accent-hover"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSendText}
            className="bento-tile flex items-center gap-1.5 rounded-full p-1.5"
          >
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              aria-label="Chọn ảnh gửi trong tin nhắn"
              onChange={handleSendPhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              aria-label="Gửi ảnh"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-paper-soft hover:text-accent"
            >
              <Camera className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleStartRecording()}
              aria-label="Ghi âm tin nhắn thoại"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-paper-soft hover:text-accent"
            >
              <Mic className="h-4 w-4" />
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("chat.placeholder")}
              className="min-w-0 flex-1 bg-transparent px-1 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
            />

            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              disabled={!draft.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        )}
      </div>

      <CallOverlay
        mode={callMode}
        partnerName={partnerName}
        partnerAvatar="/images/demo/avatar-partner.jpg"
        onEnd={() => setCallMode(null)}
      />

      <StreakDetailSheet
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        partnerName={isLiveCloud ? "Người ấy" : "Minh Anh"}
        cloudStreak={isLiveCloud ? cloudStreak : null}
        coupleId={coupleId}
        authUid={authUid}
      />
    </div>
  );
}
