"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";

export type CallMode = "audio" | "video" | null;

function formatDuration(totalSec: number): string {
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function ActiveCallModal({
  mode,
  partnerName,
  partnerAvatar,
  onEnd,
}: {
  mode: Exclude<CallMode, null>;
  partnerName: string;
  partnerAvatar: string;
  onEnd: () => void;
}) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(mode !== "video");
  const [hasVideoStream, setHasVideoStream] = useState(false);
  const [mediaNote, setMediaNote] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    const startMedia = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        if (active) {
          setMediaNote("Thiết bị chưa hỗ trợ micro/camera trên trình duyệt này.");
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === "video",
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (mode === "video" && stream.getVideoTracks().length > 0) {
          setHasVideoStream(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        }
      } catch {
        if (active) {
          setMediaNote(
            "Chưa cấp quyền micro/camera · Đang hiển thị giao diện xem trước."
          );
        }
      }
    };

    void startMedia();

    return () => {
      active = false;
      window.clearInterval(timer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [mode]);

  const toggleMic = () => {
    const next = !micMuted;
    setMicMuted(next);
    streamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = !next;
    });
  };

  const toggleCamera = () => {
    const nextOff = !cameraOff;
    setCameraOff(nextOff);
    streamRef.current?.getVideoTracks().forEach((tr) => {
      tr.enabled = !nextOff;
    });
  };

  const handleEnd = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    onEnd();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "video" ? "Cuộc gọi video" : "Cuộc gọi thoại"}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-ink-primary/95 px-6 py-10 text-white backdrop-blur-xl"
    >
      <div className="space-y-1.5 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-white/70">
          {mode === "video" ? "Gọi video" : "Gọi thoại"}
        </p>
        <h2 className="font-display text-2xl font-bold">{partnerName}</h2>
        <p className="tabular-nums text-sm font-medium text-white/85">
          Đang đổ chuông {partnerName}... · {formatDuration(elapsedSec)}
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        {mode === "video" && hasVideoStream && !cameraOff ? (
          <div className="relative aspect-[3/4] w-full max-w-[280px] overflow-hidden rounded-[28px] border-2 border-white/25 bg-black shadow-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full -scale-x-100 object-cover"
            />
            <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/50 px-2.5 py-1 text-xs backdrop-blur-md">
              <span className="relative h-5 w-5 overflow-hidden rounded-full">
                <Image
                  src={partnerAvatar}
                  alt=""
                  fill
                  sizes="20px"
                  className="object-cover"
                />
              </span>
              <span>Đang chờ {partnerName}</span>
            </div>
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            <span className="absolute h-40 w-40 animate-ping rounded-full bg-accent/25" />
            <span className="absolute h-32 w-32 rounded-full border border-white/20 bg-white/10" />
            <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-white/60 shadow-xl">
              <Image
                src={partnerAvatar}
                alt={partnerName}
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        <p className="max-w-xs text-center text-[11px] text-white/65">
          {mediaNote ?? "Đang thử micro và máy ảnh trên thiết bị của bạn"}
        </p>
      </div>

      <div className="flex items-center justify-center gap-5 pb-4">
        <button
          type="button"
          onClick={toggleMic}
          aria-label={micMuted ? "Bật micro" : "Tắt micro"}
          className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors ${
            micMuted ? "bg-white text-ink-primary" : "bg-white/15 text-white hover:bg-white/25"
          }`}
        >
          {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        {mode === "video" && (
          <button
            type="button"
            onClick={toggleCamera}
            aria-label={cameraOff ? "Bật camera" : "Tắt camera"}
            className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors ${
              cameraOff ? "bg-white text-ink-primary" : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            {cameraOff ? (
              <VideoOff className="h-5 w-5" />
            ) : (
              <Video className="h-5 w-5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleEnd}
          aria-label="Kết thúc cuộc gọi"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg transition-transform active:scale-95 hover:bg-accent-hover"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function CallOverlay({
  mode,
  partnerName,
  partnerAvatar,
  onEnd,
}: {
  mode: CallMode;
  partnerName: string;
  partnerAvatar: string;
  onEnd: () => void;
}) {
  if (!mode) return null;
  return (
    <ActiveCallModal
      key={mode}
      mode={mode}
      partnerName={partnerName}
      partnerAvatar={partnerAvatar}
      onEnd={onEnd}
    />
  );
}
