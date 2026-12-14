"use client";

import { useRef, useState } from "react";
import { ImagePlus, Mic, Send, Square } from "lucide-react";
import { MAX_CHAT_AUDIO_LEN, MAX_CHAT_PHOTO_LEN } from "@/lib/domain/chat";
import { compressImageFileToDataUrl } from "@/lib/domain/media";

interface ChatComposerProps {
  partnerName: string;
  readOnly: boolean;
  onSendText: (text: string) => Promise<void>;
  onSendPhoto: (photoUrl: string, caption: string) => Promise<void>;
  onSendAudio: (audioUrl: string, durationSec: number) => Promise<void>;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ghi âm."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

export function ChatComposer({
  partnerName,
  readOnly,
  onSendText,
  onSendPhoto,
  onSendAudio,
}: ChatComposerProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStartRef = useRef<number>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || readOnly) return;
    setSending(true);
    setError(null);
    try {
      await onSendText(trimmed);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không gửi được tin nhắn.");
    } finally {
      setSending(false);
    }
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || readOnly) return;
    setSending(true);
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 720);
      if (compressed.length > MAX_CHAT_PHOTO_LEN) {
        throw new Error("Ảnh quá nặng (tối đa 260 KB). Vui lòng chọn ảnh nhỏ hơn.");
      }
      await onSendPhoto(compressed, text.trim() || "Ảnh mới gửi");
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không gửi được ảnh.");
    } finally {
      setSending(false);
    }
  };

  const handleToggleRecording = async () => {
    if (readOnly) return;
    setError(null);

    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (
      typeof MediaRecorder === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError("Trình duyệt hiện chưa hỗ trợ ghi âm trực tiếp.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recordStartRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const durationSec = Math.max(
          1,
          Math.min(300, Math.round((Date.now() - recordStartRef.current) / 1000))
        );
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        try {
          const audioUrl = await blobToDataUrl(blob);
          if (audioUrl.length > MAX_CHAT_AUDIO_LEN) {
            setError("Đoạn ghi âm vượt quá 255 KB. Hãy thử ghi âm ngắn hơn nhé.");
            return;
          }
          await onSendAudio(audioUrl, durationSec);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Không gửi được tin nhắn thoại."
          );
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError("Không mở được micro để ghi âm.");
    }
  };

  return (
    <div className="border-t border-border-hairline bg-surface-card p-3 sm:p-3.5">
      {error && (
        <p
          role="alert"
          className="mb-2 rounded-[16px] border border-danger/25 bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          {error}
        </p>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-1.5 sm:gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handlePickPhoto(e)}
          className="hidden"
        />

        <button
          type="button"
          disabled={readOnly || sending}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Gửi ảnh trong tin nhắn"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary transition-colors hover:text-ink-primary disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={readOnly || sending}
          onClick={() => void handleToggleRecording()}
          aria-label="Ghi âm tin nhắn thoại"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${
            recording
              ? "bg-accent text-white"
              : "bg-surface-subtle text-ink-secondary hover:text-ink-primary"
          }`}
        >
          {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          disabled={readOnly}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Nhắn cho ${partnerName}...`}
          className="min-h-[42px] min-w-0 flex-1 rounded-full border border-border-hairline bg-surface-subtle/70 px-4 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent focus:bg-surface-card focus:outline-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={readOnly || sending || !text.trim()}
          aria-label="Gửi tin nhắn"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-[0_6px_16px_rgba(225,29,72,0.22)] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
