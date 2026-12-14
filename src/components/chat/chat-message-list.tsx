"use client";

import { useEffect, useRef } from "react";
import type { FirestoreChatMessage } from "@/lib/domain/chat";

interface ChatMessageListProps {
  messages: readonly FirestoreChatMessage[];
  viewerUid: string;
}

export function ChatMessageList({
  messages,
  viewerUid,
}: ChatMessageListProps) {
  const visible = messages.filter((m) => m.type !== "miss_you");
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [visible.length]);

  if (visible.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <p className="text-sm font-medium text-ink-primary">
          Chưa có tin nhắn nào giữa hai người
        </p>
        <p className="mt-1 text-xs text-ink-secondary">
          Gửi một câu hỏi thăm nhẹ hoặc bức ảnh vừa chụp nhé.
        </p>
      </div>
    );
  }

  return (
    <ul ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4 sm:px-4">
      {visible.map((msg) => {
        const isMine = msg.senderId === viewerUid;
        const isPhoto = msg.type === "photo" && Boolean(msg.photoUrl);
        return (
          <li
            key={msg.id}
            className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
          >
            {isPhoto ? (
              <div
                className={`max-w-[82%] overflow-hidden rounded-[20px] border border-border-hairline bg-surface-card shadow-[0_4px_14px_rgba(17,24,39,0.06)] ${
                  isMine ? "rounded-br-[6px]" : "rounded-bl-[6px]"
                }`}
              >
                <img
                  src={msg.photoUrl}
                  alt={msg.content || "Ảnh gửi trong cuộc trò chuyện"}
                  className="max-h-60 w-full object-cover"
                />
                {msg.content && (
                  <p className="px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-ink-primary">
                    {msg.content}
                  </p>
                )}
              </div>
            ) : (
              <div
                className={`max-w-[82%] space-y-1.5 rounded-[20px] px-4 py-2.5 text-sm ${
                  isMine
                    ? "rounded-br-[6px] bg-accent text-white"
                    : "rounded-bl-[6px] bg-surface-subtle text-ink-primary"
                }`}
              >
                {msg.type === "audio" && msg.audioUrl && (
                  <div className="space-y-1">
                    <audio controls src={msg.audioUrl} className="max-w-full" />
                    {msg.audioDurationSec && (
                      <span className="font-sans tabular-nums block text-xs opacity-80">
                        {msg.audioDurationSec} giây
                      </span>
                    )}
                  </div>
                )}

                {msg.content && (
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                )}
              </div>
            )}
            <span className="font-sans tabular-nums mt-1 px-1.5 text-[11px] text-ink-muted">
              {isMine ? "Bạn" : msg.senderName} · {msg.timeLabel}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
