"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, UserPlus } from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

const DEFAULT_COVER = "/images/demo/hero-sunset.jpg";
const COVER_STORAGE_KEY = "smallthing_custom_cover";

export function TodayHero() {
  const [coverSrc, setCoverSrc] = useState<string>(DEFAULT_COVER);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COVER_STORAGE_KEY);
      if (saved) setCoverSrc(saved);
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1200, 0.82);
      setCoverSrc(dataUrl);
      try {
        window.localStorage.setItem(COVER_STORAGE_KEY, dataUrl);
      } catch {
        // Ignore quota exceeded
      }
    } catch {
      // Ignore invalid image files
    } finally {
      event.target.value = "";
    }
  };

  const handleReset = () => {
    setCoverSrc(DEFAULT_COVER);
    try {
      window.localStorage.removeItem(COVER_STORAGE_KEY);
    } catch {
      // Ignore storage access issues
    }
  };

  const isCustom = coverSrc !== DEFAULT_COVER;

  return (
    <section className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-ink-primary shadow-[0_20px_44px_-24px_rgba(22,17,19,0.55)]">
      <Image
        src={coverSrc}
        alt="Hoàng hôn bên nhau ven hồ"
        fill
        priority
        sizes="(max-width: 448px) 100vw, 408px"
        className="object-cover"
      />
      <div className="photo-scrim absolute inset-0" />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label="Chọn ảnh bìa mới"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top bar over photo */}
      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
        <span className="rounded-full bg-black/32 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
          Bạn &amp; Minh Anh
        </span>

        <div className="flex items-center gap-1.5">
          {isCustom && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Khôi phục ảnh mặc định"
              className="inline-flex items-center gap-1 rounded-full bg-black/32 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-black/50"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Mặc định</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label="Đổi ảnh bìa"
            className="inline-flex items-center gap-1 rounded-full bg-black/32 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/50"
          >
            <Camera className="h-3 w-3" />
            <span>Đổi ảnh</span>
          </button>
          <span className="tabular-nums rounded-full bg-black/32 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
            18 · 01
          </span>
        </div>
      </div>

      {/* Bottom hero count + direct actions */}
      <div className="absolute inset-x-5 bottom-5 space-y-3.5 text-white">
        <div className="space-y-1">
          <h1 className="serif-tight font-serif text-white">
            <span className="block text-[54px] font-semibold leading-none">
              318
            </span>
            <span className="mt-1 block text-[22px] font-medium text-white/95">
              ngày bên nhau
            </span>
          </h1>
          <p className="text-xs text-white/82">
            Còn 47 ngày tới kỷ niệm 1 năm
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-ink-primary transition-transform hover:-translate-y-0.5"
          >
            <UserPlus className="h-3.5 w-3.5 text-accent" />
            <span>Mời người ấy</span>
          </Link>
          <Link
            href="/dates"
            className="inline-flex items-center rounded-full border border-white/35 bg-white/15 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25"
          >
            Đổi ngày yêu
          </Link>
        </div>
      </div>
    </section>
  );
}
