"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { CalendarHeart, Camera, RotateCcw, UserPlus } from "lucide-react";
import { calculateLoveDays } from "@/lib/date-planner/milestones";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  loadCoupleHeroSettings,
  updateCoupleHeroSettings,
} from "@/lib/firebase/dates";
import { getUserSpace } from "@/lib/firebase/pairing";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

const DEFAULT_COVER = "/images/demo/hero-sunset.jpg";
const COVER_STORAGE_KEY = "smallthing_custom_cover";
const ANNIVERSARY_STORAGE_KEY = "smallthing_anniversary_date";

export function TodayHero() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [coupleLabel, setCoupleLabel] = useState("Bạn & Minh Anh");
  const [coverSrc, setCoverSrc] = useState<string>(DEFAULT_COVER);
  const [anniversaryDate, setAnniversaryDate] = useState<string | null>(null);

  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [savingDate, setSavingDate] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const isLiveCloud = Boolean(authUid && coupleId);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COVER_STORAGE_KEY);
      if (saved) setCoverSrc(saved);
      const savedDate = window.localStorage.getItem(ANNIVERSARY_STORAGE_KEY);
      if (savedDate) setAnniversaryDate(savedDate);
    } catch {
      // Ignore storage access issues
    }
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setCoupleId(space.coupleId);
      setCoupleLabel(space.displayName || "Không gian của hai bạn");

      const hero = await loadCoupleHeroSettings(space.coupleId);
      if (hero) {
        if (hero.coupleName) setCoupleLabel(hero.coupleName);
        if (hero.coverDataUrl) setCoverSrc(hero.coverDataUrl);
        if (hero.anniversaryDate) {
          setAnniversaryDate(hero.anniversaryDate);
          setDraftDate(hero.anniversaryDate);
        }
      }
    });

    return () => unsub();
  }, []);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.78);
      setCoverSrc(dataUrl);
      if (isLiveCloud && coupleId) {
        await updateCoupleHeroSettings(coupleId, { coverDataUrl: dataUrl });
      } else {
        window.localStorage.setItem(COVER_STORAGE_KEY, dataUrl);
      }
    } catch {
      // Ignore invalid image files
    } finally {
      event.target.value = "";
    }
  };

  const handleReset = async () => {
    setCoverSrc(DEFAULT_COVER);
    if (isLiveCloud && coupleId) {
      await updateCoupleHeroSettings(coupleId, { coverDataUrl: null });
    } else {
      try {
        window.localStorage.removeItem(COVER_STORAGE_KEY);
      } catch {
        // Ignore storage access issues
      }
    }
  };

  const handleSaveAnniversary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftDate.trim()) {
      setDateError("Vui lòng chọn ngày bắt đầu bên nhau.");
      return;
    }
    setDateError(null);
    setSavingDate(true);
    try {
      setAnniversaryDate(draftDate);
      if (isLiveCloud && coupleId) {
        await updateCoupleHeroSettings(coupleId, {
          anniversaryDate: draftDate,
        });
      } else {
        window.localStorage.setItem(ANNIVERSARY_STORAGE_KEY, draftDate);
      }
      setEditingDate(false);
    } finally {
      setSavingDate(false);
    }
  };

  const isCustom = coverSrc !== DEFAULT_COVER;
  const computedSummary = anniversaryDate
    ? calculateLoveDays(anniversaryDate)
    : null;

  const displayDays = computedSummary ? computedSummary.daysTogether : 318;
  const displayBadge = computedSummary
    ? computedSummary.anniversaryLabel
    : "18 · 01";
  const displayMilestone = computedSummary
    ? computedSummary.nextMilestoneLabel
    : "Còn 47 ngày tới kỷ niệm 1 năm";

  return (
    <div className="space-y-3">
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
          <span className="truncate rounded-full bg-black/32 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            {coupleLabel}
          </span>

          <div className="flex items-center gap-1.5">
            {isCustom && (
              <button
                type="button"
                onClick={() => void handleReset()}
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
              {displayBadge}
            </span>
          </div>
        </div>

        {/* Bottom hero count + direct actions */}
        <div className="absolute inset-x-5 bottom-5 space-y-3.5 text-white">
          <div className="space-y-1">
            <h1 className="serif-tight font-serif text-white">
              <span className="block text-[54px] font-semibold leading-none">
                {displayDays}
              </span>
              <span className="mt-1 block text-[22px] font-medium text-white/95">
                ngày bên nhau
              </span>
            </h1>
            <p className="text-xs text-white/82">{displayMilestone}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-ink-primary transition-transform hover:-translate-y-0.5"
            >
              <UserPlus className="h-3.5 w-3.5 text-accent" />
              <span>Mời người ấy</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setDraftDate(anniversaryDate ?? "");
                setDateError(null);
                setEditingDate((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25"
            >
              <CalendarHeart className="h-3.5 w-3.5" />
              <span>Đổi ngày yêu</span>
            </button>
          </div>
        </div>
      </section>

      {editingDate && (
        <form
          noValidate
          onSubmit={handleSaveAnniversary}
          className="paper-card rounded-[20px] p-3.5 space-y-2.5 text-xs"
        >
          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">
              Chọn ngày bắt đầu bên nhau
            </span>
            <div className="flex gap-2">
              <input
                type="date"
                value={draftDate}
                onChange={(e) => {
                  setDraftDate(e.target.value);
                  if (dateError) setDateError(null);
                }}
                className="tabular-nums min-w-0 flex-1 rounded-xl border border-paper-border-strong bg-white px-3 py-2 text-xs text-ink-primary outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setEditingDate(false)}
                className="rounded-full px-3 py-2 font-medium text-ink-muted"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingDate}
                className="rounded-full bg-accent px-4 py-2 font-semibold text-white disabled:opacity-60"
              >
                {savingDate ? "Đang lưu..." : "Lưu ngày"}
              </button>
            </div>
          </label>
          {dateError && (
            <p role="alert" className="font-medium text-accent">
              {dateError}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
