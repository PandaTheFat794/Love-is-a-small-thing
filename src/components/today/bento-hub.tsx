"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  Camera,
  ChevronRight,
  Heart,
  MoreHorizontal,
  RotateCcw,
  Sun,
  UserPlus,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  StreakBadge,
  StreakDetailSheet,
  useCoupleStreak,
} from "@/components/streak/streak-sheet";
import {
  CHAT_UPDATED_EVENT,
  countMyMissYouToday,
  loadMessages,
  sendMissYouPulse,
} from "@/lib/chat/preview-store";
import { calculateLoveDays } from "@/lib/date-planner/milestones";
import {
  countMissYouToday,
  sendCoupleMessage,
  subscribeCoupleMessages,
} from "@/lib/firebase/chat";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  loadCoupleHeroSettings,
  loadDatePlans,
  updateCoupleHeroSettings,
} from "@/lib/firebase/dates";
import {
  computeExpenseSummary,
  EXPENSES_UPDATED_EVENT,
  formatVnd,
  INITIAL_PREVIEW_EXPENSES,
  loadPreviewExpenses,
  subscribeExpenses,
  type FirestoreExpense,
} from "@/lib/firebase/expenses";
import { loadCoupleHandbooks } from "@/lib/firebase/handbook";
import { getUserSpace } from "@/lib/firebase/pairing";
import {
  recordCloudStreakActivity,
  saveMyDailyMood,
  subscribeCoupleMoods,
  subscribeCoupleStreak,
} from "@/lib/firebase/space-sync";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";
import {
  recordMyStreakActivity,
  type CoupleStreakState,
} from "@/lib/streak/daily-streak";

const DEFAULT_COVER = "/images/demo/hero-sunset.jpg";
const COVER_STORAGE_KEY = "smallthing_custom_cover";
const ANNIVERSARY_STORAGE_KEY = "smallthing_anniversary_date";
const DAILY_MOOD_STORAGE_KEY = "smallthing_daily_mood_v1";
const MOOD_OPTIONS = ["Vui vẻ", "Nhớ bạn", "Hơi mệt", "Đói bụng"] as const;

interface FloatingHeart {
  id: number;
  offsetX: number;
}

const PREVIEW_DIGEST = {
  weatherLabel: "24°C · Trời đẹp",
  dateTime: "Thứ 7 · 19:00",
  dateDesc: "Đi dạo phố Trúc Bạch & ăn phở cuốn",
  partnerTitle: "ĐỪNG QUÊN VỀ MINH ANH",
  allergy: "Dị ứng: Hải sản có vỏ",
  drink: "Ô long nhài · 30% đường · Ít đá",
  sizes: "Áo S · Giày 37 · Nhẫn 11",
  foods: "Bún chả · Phở cuốn",
};

export function BentoHub() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [coupleLabel, setCoupleLabel] = useState("Bạn & Minh Anh");
  const [coverSrc, setCoverSrc] = useState<string>(DEFAULT_COVER);
  const [anniversaryDate, setAnniversaryDate] = useState<string | null>(null);

  const [sentCount, setSentCount] = useState(0);
  const [justSent, setJustSent] = useState(false);
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const [digest, setDigest] = useState(PREVIEW_DIGEST);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftDate, setDraftDate] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [savingDate, setSavingDate] = useState(false);

  const [myMood, setMyMood] = useState<string>("Vui vẻ");
  const [moodNote, setMoodNote] = useState("");
  const [moodSaved, setMoodSaved] = useState(false);
  const [partnerMoodStatus, setPartnerMoodStatus] = useState<string | null>(
    null
  );
  const [cloudStreak, setCloudStreak] = useState<CoupleStreakState | null>(null);
  const [expenses, setExpenses] = useState<FirestoreExpense[]>(
    INITIAL_PREVIEW_EXPENSES
  );
  const [streakOpen, setStreakOpen] = useState(false);

  const isLiveCloud = Boolean(authUid && coupleId);
  const streak = useCoupleStreak(isLiveCloud ? cloudStreak : null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COVER_STORAGE_KEY);
      if (saved) setCoverSrc(saved);
      const savedDate = window.localStorage.getItem(ANNIVERSARY_STORAGE_KEY);
      if (savedDate) setAnniversaryDate(savedDate);
      const savedMoodRaw = window.localStorage.getItem(DAILY_MOOD_STORAGE_KEY);
      if (savedMoodRaw) {
        const parsed = JSON.parse(savedMoodRaw) as {
          mood?: string;
          note?: string;
        };
        if (parsed.mood) setMyMood(parsed.mood);
        if (typeof parsed.note === "string") setMoodNote(parsed.note);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (isLiveCloud) return;
    const sync = () => setSentCount(countMyMissYouToday(loadMessages()));
    const syncExp = () => setExpenses(loadPreviewExpenses());
    sync();
    syncExp();
    window.addEventListener(CHAT_UPDATED_EVENT, sync);
    window.addEventListener(EXPENSES_UPDATED_EVENT, syncExp);
    return () => {
      window.removeEventListener(CHAT_UPDATED_EVENT, sync);
      window.removeEventListener(EXPENSES_UPDATED_EVENT, syncExp);
    };
  }, [isLiveCloud]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    let unsubMessages: (() => void) | null = null;
    let unsubStreak: (() => void) | null = null;
    let unsubMoods: (() => void) | null = null;
    let unsubExpenses: (() => void) | null = null;

    const cleanupSubs = () => {
      if (unsubMessages) unsubMessages();
      if (unsubStreak) unsubStreak();
      if (unsubMoods) unsubMoods();
      if (unsubExpenses) unsubExpenses();
      unsubMessages = null;
      unsubStreak = null;
      unsubMoods = null;
      unsubExpenses = null;
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupSubs();

      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        setCloudStreak(null);
        setPartnerMoodStatus(null);
        setDigest(PREVIEW_DIGEST);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);
      setCoupleLabel(space.displayName || "Không gian của hai bạn");

      unsubMessages = subscribeCoupleMessages(space.coupleId, (msgs) => {
        setSentCount(countMissYouToday(msgs, user.uid));
      });
      unsubStreak = subscribeCoupleStreak(
        space.coupleId,
        user.uid,
        setCloudStreak
      );
      unsubMoods = subscribeCoupleMoods(
        space.coupleId,
        user.uid,
        ({ mine, partner }) => {
          if (mine) {
            setMyMood(mine.mood);
            setMoodNote(mine.note);
          }
          if (partner) {
            setPartnerMoodStatus(
              `${partner.authorName} · Đang ${partner.mood.toLowerCase()}`
            );
          }
        }
      );
      unsubExpenses = subscribeExpenses(space.coupleId, setExpenses);

      try {
        const [hero, plans, hb] = await Promise.all([
          loadCoupleHeroSettings(space.coupleId),
          loadDatePlans(space.coupleId),
          loadCoupleHandbooks(
            space.coupleId,
            user.uid,
            space.displayName,
            space.nickname
          ),
        ]);

        if (hero) {
          if (hero.coupleName) setCoupleLabel(hero.coupleName);
          if (hero.coverDataUrl) setCoverSrc(hero.coverDataUrl);
          if (hero.anniversaryDate) {
            setAnniversaryDate(hero.anniversaryDate);
            setDraftDate(hero.anniversaryDate);
          }
        }

        const nextPlan = plans[0];
        const target = hb.partner ?? hb.mine;
        const sizeParts = target.sizes
          .filter((s) => s.value.trim().length > 0)
          .slice(0, 3)
          .map((s) => `${s.label} ${s.value}`);

        setDigest({
          weatherLabel: nextPlan ? nextPlan.statusLabel : "Lên lịch mới",
          dateTime: nextPlan
            ? `${nextPlan.date} · ${nextPlan.time}`
            : "Chưa có lịch hẹn",
          dateDesc: nextPlan
            ? nextPlan.location || nextPlan.title
            : "Chạm để lên kế hoạch buổi hẹn tới",
          partnerTitle: hb.partner
            ? `ĐỪNG QUÊN VỀ ${hb.partner.name.toUpperCase()}`
            : "SỔ TAY CỦA BẠN",
          allergy: target.allergies.trim()
            ? `Dị ứng: ${target.allergies}`
            : "Chưa ghi dị ứng",
          drink: target.drinks[0]?.name
            ? `${target.drinks[0].name}${target.drinks[0].detail ? ` · ${target.drinks[0].detail}` : ""}`
            : "Chạm để thêm đồ uống tủ",
          sizes:
            sizeParts.length > 0
              ? sizeParts.join(" · ")
              : "Chưa cập nhật size đồ",
          foods: target.foods.trim()
            ? target.foods.trim()
            : "Chạm để thêm món thích",
        });
      } catch {
        // Keep fallback values on transient fetch failure
      }
    });

    return () => {
      unsubAuth();
      cleanupSubs();
    };
  }, []);

  const triggerFloatingHearts = () => {
    setJustSent(true);
    const baseId = Date.now();
    const burst: FloatingHeart[] = [
      { id: baseId + 1, offsetX: -12 },
      { id: baseId + 2, offsetX: 0 },
      { id: baseId + 3, offsetX: 12 },
    ];
    setHearts((prev) => [...prev, ...burst]);
    setTimeout(() => {
      setHearts((prev) =>
        prev.filter((h) => !burst.some((b) => b.id === h.id))
      );
    }, 950);
    setTimeout(() => setJustSent(false), 2200);
  };

  const handleMissYouPress = async () => {
    triggerFloatingHearts();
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
    const updated = sendMissYouPulse("Bạn");
    setSentCount(countMyMissYouToday(updated));
  };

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
      // Ignore invalid files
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
        // Ignore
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

  const persistMood = (nextMood: string, nextNote: string) => {
    try {
      window.localStorage.setItem(
        DAILY_MOOD_STORAGE_KEY,
        JSON.stringify({ mood: nextMood, note: nextNote })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectMood = (mood: string) => {
    setMyMood(mood);
    persistMood(mood, moodNote);
    recordMyStreakActivity();
    if (isLiveCloud && coupleId && authUid) {
      void saveMyDailyMood(coupleId, authUid, authName, mood, moodNote);
      void recordCloudStreakActivity(coupleId, authUid);
    }
    setMoodSaved(true);
    setTimeout(() => setMoodSaved(false), 1600);
  };

  const handleSaveMoodNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = moodNote.trim();
    persistMood(myMood, cleaned);
    recordMyStreakActivity();
    if (isLiveCloud && coupleId && authUid) {
      void saveMyDailyMood(coupleId, authUid, authName, myMood, cleaned);
      void recordCloudStreakActivity(coupleId, authUid);
    }
    setMoodSaved(true);
    setTimeout(() => setMoodSaved(false), 1600);
  };

  const expenseSummary = computeExpenseSummary(
    expenses,
    isLiveCloud && authUid ? authUid : "me",
    isLiveCloud ? "Người ấy" : "Minh Anh"
  );

  const isCustom = coverSrc !== DEFAULT_COVER;
  const computedSummary = anniversaryDate
    ? calculateLoveDays(anniversaryDate)
    : null;
  const displayDays = computedSummary ? computedSummary.daysTogether : 318;
  const displayMilestone = computedSummary
    ? computedSummary.nextMilestoneLabel
    : "Còn 47 ngày tới kỷ niệm 1 năm";

  return (
    <>
      <div className="space-y-3.5">
        {/* Greeting strip with dual overlapping avatars + TikTok-style Streak */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-9 w-14 shrink-0 items-center">
              <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-paper-bg">
                <Image
                  src="/images/demo/avatar-mine.jpg"
                  alt="Bạn"
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <div className="relative -ml-3 h-9 w-9 overflow-hidden rounded-full border-2 border-paper-bg">
                <Image
                  src="/images/demo/avatar-partner.jpg"
                  alt="Minh Anh"
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Không gian riêng của hai bạn
              </p>
              <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink-primary">
                {coupleLabel}
              </p>
            </div>
          </div>

          <StreakBadge
            days={streak.days}
            isActiveToday={streak.isActiveToday}
            isBroken={streak.isBroken}
            onClick={() => setStreakOpen(true)}
          />
        </div>

        {/* BENTO TILE 1 (2x1): Hero Rose Gradient Love Counter + Pulse Ring */}
        <div className="relative">
          {justSent && (
            <div
              role="status"
              className="pointer-events-none absolute left-1/2 -top-2.5 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-accent/20 bg-paper-surface px-3 py-1 text-[11px] font-semibold text-accent shadow-sm"
            >
              {isLiveCloud ? "Đã gửi nỗi nhớ!" : "Đã gửi nỗi nhớ tới Minh Anh!"}
            </div>
          )}

          <section className="hero-soft-blush relative overflow-hidden rounded-[26px] p-5 text-ink-primary">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              aria-label="Chọn ảnh bìa mới"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent-ink">
                  Hành trình bên nhau
                </p>

                <h1 className="font-display flex items-baseline gap-1.5 leading-none">
                  <span className="tabular-nums text-[48px] font-extrabold tracking-[-0.03em] text-ink-primary">
                    {displayDays}
                  </span>{" "}
                  <span className="text-[17px] font-medium text-ink-secondary">
                    ngày bên nhau
                  </span>
                </h1>

                <div className="h-1.5 w-full max-w-[196px] overflow-hidden rounded-full bg-white/75">
                  <div className="h-full w-[86%] rounded-full bg-accent" />
                </div>

                <p className="text-xs text-ink-secondary">{displayMilestone}</p>
              </div>

              {/* Right Column: Fixed-width Pulse Ring + Cover Customize (no shift on click) */}
              <div className="flex w-[96px] shrink-0 flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftDate(anniversaryDate ?? "");
                    setDateError(null);
                    setSheetOpen(true);
                  }}
                  aria-label="Tùy chỉnh ảnh bìa và ngày yêu"
                  className="self-end rounded-full bg-white/75 p-1.5 text-ink-secondary transition-colors hover:bg-white hover:text-accent"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                <div className="relative">
                  {hearts.map((heart) => (
                    <span
                      key={heart.id}
                      aria-hidden="true"
                      style={{ left: `calc(50% + ${heart.offsetX}px)` }}
                      className="animate-float-heart pointer-events-none absolute -top-2 z-10 -translate-x-1/2 text-accent"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => void handleMissYouPress()}
                    aria-label="Gửi tín hiệu đang nhớ bạn"
                    className="flex h-[76px] w-[76px] items-center justify-center rounded-full border border-accent/25 bg-white/70 transition-transform active:scale-90"
                  >
                    <span className="flex h-13 w-13 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                      <Heart className="h-6 w-6 fill-current" />
                    </span>
                  </button>
                </div>

                <span className="w-full whitespace-nowrap text-center tabular-nums text-[10.5px] font-semibold text-accent-ink">
                  {justSent ? `Đã gửi · ${sentCount}` : `Nhớ bạn · ${sentCount}`}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* BENTO ROW 2 (1x1 Locket Peek + 1x1 Weather & Next Date) */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/memories"
            className="group relative aspect-square overflow-hidden rounded-[24px] border border-paper-border bg-blush-velvet"
          >
            <Image
              src={coverSrc}
              alt="Khoảnh khắc gần nhất"
              fill
              priority
              sizes="180px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="photo-scrim absolute inset-0" />
            <span className="absolute left-3 top-3 rounded-full bg-paper-surface/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.05em] text-ink-primary backdrop-blur-sm">
              Mới nhất
            </span>
            <div className="absolute inset-x-3.5 bottom-3.5 text-white">
              <p className="font-display text-sm font-semibold leading-snug">
                Hoàng hôn Hồ Tây
              </p>
              <p className="text-[11px] text-white/85">2 giờ trước · 2 lượt thả tim</p>
            </div>
          </Link>

          <Link
            href="/dates"
            className="flex aspect-square flex-col justify-between rounded-[24px] border border-sage/20 bg-sage-soft p-4 transition-colors hover:border-sage/40"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sage">
              <Sun className="h-4 w-4 shrink-0" strokeWidth={1.9} />
              <span className="truncate">{digest.weatherLabel}</span>
            </div>

            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-sage">
              Còn 2 ngày · 2 người
            </span>

            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-sage">
                Buổi hẹn tới
              </p>
              <p className="font-display text-base font-bold leading-tight text-ink-primary">
                {digest.dateTime}
              </p>
              <p className="line-clamp-2 text-xs leading-snug text-ink-secondary">
                {digest.dateDesc}
              </p>
            </div>
          </Link>
        </div>

        {/* BENTO TILE 3 (2x1): Partner Quick Cheat-Sheet */}
        <Link
          href="/handbook"
          className="bento-tile block rounded-[24px] p-4 transition-colors hover:border-accent/40"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              {digest.partnerTitle}
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-accent">
              <span>Sổ tay</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent">
              {digest.allergy}
            </span>
            <span className="rounded-full bg-paper-soft px-3 py-1.5 text-xs font-medium text-ink-primary">
              {digest.drink}
            </span>
            <span className="rounded-full bg-paper-soft px-3 py-1.5 text-xs font-medium text-ink-primary">
              {digest.sizes}
            </span>
            <span className="rounded-full bg-paper-soft px-3 py-1.5 text-xs font-medium text-ink-secondary">
              {digest.foods}
            </span>
          </div>
        </Link>

        {/* BENTO TILE 4 (2x1): Daily Mood & Quick Note */}
        <section className="bento-tile space-y-3 rounded-[24px] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Tâm trạng hôm nay
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-medium text-sage">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-sage"
              />
              <span>
                {partnerMoodStatus ??
                  (isLiveCloud ? "Người ấy · Đang kết nối" : "Minh Anh · Đang vui vẻ")}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MOOD_OPTIONS.map((mood) => {
              const selected = myMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => handleSelectMood(mood)}
                  aria-pressed={selected}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? "bg-accent text-white"
                      : "bg-paper-soft text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSaveMoodNote} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={80}
              value={moodNote}
              onChange={(e) => {
                setMoodNote(e.target.value);
                if (moodSaved) setMoodSaved(false);
              }}
              placeholder="Để lại 1 dòng nhỏ cho Minh Anh..."
              className="min-w-0 flex-1 rounded-full border border-paper-border bg-paper-bg/70 px-3.5 py-1.5 text-xs text-ink-primary placeholder:text-ink-muted outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-paper-soft px-3 py-1.5 text-[11px] font-semibold text-accent-ink transition-colors hover:bg-accent-soft"
            >
              {moodSaved ? "Đã lưu" : "Ghi nhanh"}
            </button>
          </form>
        </section>

        {/* BENTO TILE 5 (2x1): Shared Couple Expenses Summary */}
        <Link
          href="/expenses"
          className="bento-tile flex items-center justify-between gap-3 rounded-[24px] p-4 transition-colors hover:border-accent/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Wallet className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Chi tiêu tháng này
              </p>
              <p className="font-display tabular-nums text-base font-bold text-ink-primary">
                {formatVnd(expenseSummary.totalSpent)}
              </p>
              <p className="truncate text-xs text-ink-secondary">
                {expenseSummary.statusText}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-accent">
            <span>Chi tiết</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>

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
      <StreakDetailSheet
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        partnerName={isLiveCloud ? "Người ấy" : "Minh Anh"}
        cloudStreak={isLiveCloud ? cloudStreak : null}
        coupleId={coupleId}
        authUid={authUid}
      />
    </>
  );
}
