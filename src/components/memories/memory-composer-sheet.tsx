"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useSpace } from "@/components/providers/space-provider";
import { compressImageFileToDataUrl } from "@/lib/domain/media";
import {
  MAX_MEMORY_IMAGES,
  MAX_MEMORY_TOTAL_IMAGES_LEN,
  type MemoryInput,
} from "@/lib/domain/memories";
import { PREVIEW_COVER_DEFAULT } from "@/lib/preview/store";

interface MemoryComposerSheetProps {
  open: boolean;
  onClose: () => void;
  readOnly: boolean;
  onCreate: (input: MemoryInput) => Promise<void>;
}

export function MemoryComposerSheet({
  open,
  onClose,
  readOnly,
  onCreate,
}: MemoryComposerSheetProps) {
  const { mode } = useSpace();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraInfo, setCameraInfo] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open && cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
  }, [cameraStream, open]);

  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  const stopCamera = () => {
    cameraStream?.getTracks().forEach((t) => t.stop());
    setCameraStream(null);
  };

  const handleOpenCamera = async () => {
    setError(null);
    setCameraInfo(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraInfo("Không mở được máy ảnh, hãy chọn ảnh từ thư viện nhé.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setCameraStream(stream);
    } catch {
      setCameraInfo("Không mở được máy ảnh, bạn có thể chọn ảnh từ thư viện nhé.");
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    if (images.length >= MAX_MEMORY_IMAGES) {
      setError("Mỗi bài chỉ đăng tối đa 4 ảnh.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(720, video.videoWidth || 720);
    canvas.height = Math.min(720, video.videoHeight || 540);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    const next = [...images, dataUrl];
    const totalLen = next.reduce((sum, s) => sum + s.length, 0);
    if (totalLen > MAX_MEMORY_TOTAL_IMAGES_LEN) {
      setError(
        "Tổng dung lượng các ảnh vượt mức cho phép (720 KB). Hãy giảm bớt ảnh."
      );
      return;
    }
    setImages(next);
    stopCamera();
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);

    if (images.length + files.length > MAX_MEMORY_IMAGES) {
      setError("Mỗi bài chỉ đăng tối đa 4 ảnh.");
      return;
    }

    try {
      const compressed: string[] = [];
      for (const file of files) {
        const url = await compressImageFileToDataUrl(file, 760);
        compressed.push(url);
      }
      const next = [...images, ...compressed];
      const totalLen = next.reduce((sum, item) => sum + item.length, 0);
      if (totalLen > MAX_MEMORY_TOTAL_IMAGES_LEN) {
        setError(
          "Tổng dung lượng các ảnh vượt mức cho phép (720 KB). Hãy chọn ảnh nhẹ hơn hoặc giảm bớt ảnh."
        );
        return;
      }
      setImages(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xử lý ảnh đã chọn."
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setError(null);

    const finalImages =
      images.length > 0
        ? images
        : mode === "preview"
          ? [PREVIEW_COVER_DEFAULT]
          : [];

    if (finalImages.length === 0) {
      setError("Vui lòng chọn ít nhất 1 ảnh kỷ niệm.");
      return;
    }

    if (finalImages.length > MAX_MEMORY_IMAGES) {
      setError("Mỗi bài chỉ đăng tối đa 4 ảnh.");
      return;
    }

    setSaving(true);
    try {
      await onCreate({
        title: title.trim(),
        content: content.trim(),
        location: location.trim(),
        images: finalImages,
        isPrivate,
      });
      setTitle("");
      setContent("");
      setLocation("");
      setImages([]);
      setIsPrivate(false);
      stopCamera();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không đăng được kỷ niệm lúc này."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      title="Viết kỷ niệm mới"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="memory-photo-picker"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Chọn ảnh ({images.length}/4)</span>
            </label>
            <input
              id="memory-photo-picker"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="Chọn ảnh kỷ niệm"
              onChange={(e) => void handleFilesSelected(e)}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => void handleOpenCamera()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-border-hairline bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink-primary hover:border-border-strong"
            >
              <Camera className="h-4 w-4" />
              <span>Chụp ngay</span>
            </button>
          </div>

          {cameraInfo && (
            <p className="text-xs text-ink-secondary">{cameraInfo}</p>
          )}

          {cameraStream && (
            <div className="space-y-2 overflow-hidden rounded-[14px] border border-border-hairline bg-surface-subtle p-2">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full rounded-[10px] object-cover"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  className="min-h-[40px] flex-1 rounded-[10px] bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Chụp khung hình này
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[40px] rounded-[10px] border border-border-strong bg-surface-card px-3 py-1.5 text-xs font-medium text-ink-secondary"
                >
                  Đóng máy ảnh
                </button>
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((src, idx) => (
                <div
                  key={`${idx}-${src.slice(0, 16)}`}
                  className="relative aspect-square overflow-hidden rounded-[10px] border border-border-hairline"
                >
                  <img
                    src={src}
                    alt={`Ảnh đã chọn ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label={`Bỏ ảnh ${idx + 1}`}
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Tiêu đề</span>
          <input
            type="text"
            required
            placeholder="Tiêu đề khoảnh khắc (vd: Cà phê chiều mưa)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Câu chuyện nhỏ</span>
          <textarea
            rows={3}
            placeholder="Ghi lại điều khiến bạn mỉm cười..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Địa điểm</span>
          <input
            type="text"
            placeholder="Ví dụ: Hồ Tây, Hà Nội"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="flex min-h-[44px] items-center gap-2.5 text-xs font-medium text-ink-primary">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent-primary)]"
          />
          <span>Riêng tư (chỉ mình tôi thấy)</span>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || readOnly}
          className="min-h-[44px] w-full rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {saving ? "Đang đăng..." : "Đăng kỷ niệm"}
        </button>
      </form>
    </BottomSheet>
  );
}
