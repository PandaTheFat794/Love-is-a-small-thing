"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Camera, Heart, Send } from "lucide-react";
import {
  appendMessage,
  CHAT_UPDATED_EVENT,
  INITIAL_CHAT_MESSAGES,
  loadMessages,
  sendMissYouPulse,
  type CoupleMessage,
} from "@/lib/chat/preview-store";
import {
  sendCoupleMessage,
  subscribeCoupleMessages,
} from "@/lib/firebase/chat";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

export function ChatPreview() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CoupleMessage[]>(
    INITIAL_CHAT_MESSAGES
  );
  const [draft, setDraft] = useState("");
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isLiveCloud = Boolean(authUid && coupleId);

  // Preview fallback sync when signed out
  useEffect(() => {
    if (isLiveCloud) return;
    const sync = () => setMessages(loadMessages());
    sync();
    window.addEventListener(CHAT_UPDATED_EVENT, sync);
    return () => window.removeEventListener(CHAT_UPDATED_EVENT, sync);
  }, [isLiveCloud]);

  // Real-time Firestore messages listener when signed in
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    let unsubMessages: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubMessages) {
        unsubMessages();
        unsubMessages = null;
      }

      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);

      unsubMessages = subscribeCoupleMessages(space.coupleId, (cloudList) => {
        setMessages(
          cloudList.map((m) => ({
            id: m.id,
            sender: m.senderId === user.uid ? "me" : "partner",
            type: m.type,
            content: m.content,
            photoUrl: m.photoUrl,
            timeLabel: m.timeLabel,
            createdAt: m.createdAtMs,
          }))
        );
      });
    });

    return () => {
      unsubAuth();
      if (unsubMessages) unsubMessages();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setDraft("");

    if (isLiveCloud && coupleId && authUid) {
      await sendCoupleMessage(coupleId, authUid, authName, {
        type: "text",
        content: trimmed,
      });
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
      if (isLiveCloud && coupleId && authUid) {
        await sendCoupleMessage(coupleId, authUid, authName, {
          type: "photo",
          content: "Vừa gửi một ảnh",
          photoUrl: dataUrl,
        });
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

  const handleQuickMissYou = async () => {
    if (isLiveCloud && coupleId && authUid) {
      await sendCoupleMessage(coupleId, authUid, authName, {
        type: "miss_you",
        content: `${authName} vừa gửi tín hiệu · Đang nhớ bạn`,
      });
      return;
    }
    setMessages(sendMissYouPulse("Bạn"));
  };

  return (
    <div className="flex min-h-[calc(100dvh-11.5rem)] flex-col justify-between gap-4">
      {/* Partner Chat Header */}
      <header className="flex items-center justify-between gap-3 border-b border-paper-border/80 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-paper-border">
            <Image
              src="/images/demo/avatar-partner.jpg"
              alt="Minh Anh"
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div>
            <h1 className="font-serif text-[17px] font-semibold leading-tight text-ink-primary">
              {isLiveCloud ? "Không gian trò chuyện" : "Minh Anh"}
            </h1>
            <p className="flex items-center gap-1.5 text-[11px] text-sage">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" />
              <span>
                {isLiveCloud ? "Đồng bộ trực tiếp" : "Đang trực tuyến"}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleQuickMissYou()}
          className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-ink transition-transform active:scale-95 hover:bg-accent hover:text-white"
        >
          <Heart className="h-3.5 w-3.5 fill-current" />
          <span>Nhớ bạn</span>
        </button>
      </header>

      {/* Message Thread */}
      <div className="flex-1 space-y-3 overflow-y-auto px-0.5 py-1">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            Chưa có tin nhắn nào. Hãy gửi lời chào hoặc bấm &ldquo;Nhớ bạn&rdquo;!
          </p>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender === "me";

            if (msg.type === "miss_you") {
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                >
                  <div className="inline-flex max-w-[85%] items-center gap-2 rounded-2xl border border-accent/25 bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent-ink">
                    <Heart className="h-3.5 w-3.5 shrink-0 fill-current text-accent" />
                    <span>{msg.content}</span>
                    <span className="tabular-nums text-[10px] text-ink-muted">
                      {msg.timeLabel}
                    </span>
                  </div>
                </div>
              );
            }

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
                  <p>{msg.content}</p>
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

      {/* Composer Bar */}
      <form
        noValidate
        onSubmit={handleSendText}
        className="flex items-center gap-2 rounded-full border border-paper-border bg-paper-surface p-1.5"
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
    </div>
  );
}
