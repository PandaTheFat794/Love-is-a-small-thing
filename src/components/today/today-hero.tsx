"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  Camera,
  ChevronRight,
  MoreHorizontal,
  RotateCcw,
  UserPlus,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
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

  const [sheetOpen, setSheetOpen] = useState(false);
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
      setSheetOpen(false);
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
      setSheetOpen(false);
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
    <>
      <section className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-ink-primary shadow-[0_20px_44px_-26px_rgba(28,25,23,0.42)]">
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

        {/* Quiet top bar over photo */}
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="tabular-nums truncate rounded-full bg-black/28 px-3 py-1.5 text-[11.5px] font-medium text-white/95 backdrop-blur-md">
            {coupleLabel} · {displayBadge}
          </span>

          <button
            type="button"
            onClick={() => {
              setDraftDate(anniversaryDate ?? "");
              setDateError(null);
              setSheetOpen(true);
            }}
            aria-label="Tùy chỉnh ảnh bìa và ngày yêu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/28 text-white backdrop-blur-md transition-colors hover:bg-black/45"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom editorial typography */}
        <div className="absolute inset-x-6 bottom-6 text-white">
          <h1 className="serif-tight font-serif text-white">
            <span className="tabular-nums block text-[58px] font-medium leading-[0.95]">
              {displayDays}
            </span>
            <span className="mt-1.5 block text-[20px] font-normal text-white/92">
              ngày bên nhau
            </span>
          </h1>
          <p className="mt-1.5 text-[13px] text-white/78">
            {displayMilestone}
          </p>
        </div>
      </section>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Tùy chỉnh trang bìa"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full items-center justify-between rounded-2xl border border-paper-border bg-paper-bg/70 px-4 py-3 text-sm font-medium text-ink-primary transition-colors hover:bg-paper-soft"
            >
              <span className="flex items-center gap-2.5">
                <Camera className="h-4 w-4 text-accent" />
                <span>Đổi ảnh bìa</span>
              </span>
              <ChevronRight className="h-4 w-4 text-ink-muted" />
            </button>

            {isCustom && (
              <button
                type="button"
                onClick={() => void handleReset()}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-paper-border px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-paper-soft hover:text-ink-primary"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Khôi phục ảnh mặc định</span>
              </button>
            )}
          </div>

          <form
            noValidate
            onSubmit={handleSaveAnniversary}
            className="space-y-2 border-t border-paper-border pt-4"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                Ngày bắt đầu bên nhau
              </span>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={draftDate}
                  onChange={(e) => {
                    setDraftDate(e.target.value);
                    if (dateError) setDateError(null);
                  }}
                  className="tabular-nums min-w-0 flex-1 rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={savingDate}
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {savingDate ? "Đang lưu..." : "Lưu ngày"}
                </button>
              </div>
            </label>
            {dateError && (
              <p role="alert" className="text-xs font-medium text-accent">
                {dateError}
              </p>
            )}
          </form>

          <Link
            href="/settings"
            onClick={() => setSheetOpen(false)}
            className="flex items-center justify-between rounded-2xl border border-paper-border bg-paper-bg/70 px-4 py-3 text-sm font-medium text-ink-primary transition-colors hover:bg-paper-soft"
          >
            <span className="flex items-center gap-2.5">
              <UserPlus className="h-4 w-4 text-accent" />
              <span>Mời người ấy vào không gian</span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" />
          </Link>
        </div>
      </BottomSheet>
    </>
  );
}
