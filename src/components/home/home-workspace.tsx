"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, UserPlus } from "lucide-react";
import { AnniversaryCard } from "@/components/home/anniversary-card";
import { BilateralStatusBar } from "@/components/home/bilateral-status-bar";
import { HomeDigestColumn } from "@/components/home/home-digest-column";
import { useSpace } from "@/components/providers/space-provider";
import { StreakDetailSheet, useCoupleStreak } from "@/components/streak/streak-sheet";
import {
  calculateDaysUntilDate,
  type FirestoreDatePlan,
  type FirestoreMilestone,
} from "@/lib/domain/dates";
import type { FirestoreExpense } from "@/lib/domain/expenses";
import type { PartnerNote } from "@/lib/domain/handbook";
import type { FirestoreMemory } from "@/lib/domain/memories";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import type { CoupleStreakState } from "@/lib/domain/streak";
import { sendCoupleMessage } from "@/lib/firebase/chat";
import {
  loadCoupleHeroSettings,
  loadDatePlans,
  loadMilestones,
  updateCoupleHeroSettings,
} from "@/lib/firebase/dates";
import { loadExpenses } from "@/lib/firebase/expenses";
import {
  loadCoupleHandbooks,
  loadVisiblePartnerNotes,
} from "@/lib/firebase/handbook";
import { loadVisibleMemories } from "@/lib/firebase/memories";
import {
  clearMyDailyStory,
  recordCloudStreakActivity,
  saveMyDailyMood,
  saveMyDailyStory,
  subscribeCoupleMoods,
  subscribeCoupleStreak,
  type DailyMoodEntry,
} from "@/lib/firebase/space-sync";
import {
  PREVIEW_UPDATED_EVENT,
  incrementPreviewMissYou,
  loadPreviewAnniversaryDate,
  loadPreviewCoverDataUrl,
  loadPreviewDailyMood,
  loadPreviewDatePlans,
  loadPreviewExpenses,
  loadPreviewMemories,
  loadPreviewMilestones,
  loadPreviewMineHandbook,
  loadPreviewMissYouCount,
  loadPreviewMyStory,
  loadPreviewNotes,
  loadPreviewPartnerAvatar,
  loadPreviewPartnerStory,
  recordPreviewStreakActivity,
  savePreviewAnniversaryDate,
  savePreviewCoverDataUrl,
  savePreviewDailyMood,
  savePreviewMyStory,
} from "@/lib/preview/store";

interface HomeDataState {
  coupleName: string;
  resolvedPartnerName: string;
  myAvatarUrl: string | null;
  partnerAvatarUrl: string | null;
  anniversaryDate: string | null;
  coverDataUrl: string | null;
  datePlans: FirestoreDatePlan[];
  milestones: FirestoreMilestone[];
  expenses: FirestoreExpense[];
  memories: FirestoreMemory[];
  notes: PartnerNote[];
}

function emptyCloudHomeData(partnerFallback: string): HomeDataState {
  return {
    coupleName: `Bạn & ${partnerFallback}`,
    resolvedPartnerName: partnerFallback,
    myAvatarUrl: null,
    partnerAvatarUrl: null,
    anniversaryDate: null,
    coverDataUrl: null,
    datePlans: [],
    milestones: [],
    expenses: [],
    memories: [],
    notes: [],
  };
}

export function HomeWorkspace() {
  const { mode, space, coupleStatus, viewerProfile, partnerName } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [data, setData] = useState<HomeDataState>(() =>
    emptyCloudHomeData(partnerName)
  );
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [cloudStreak, setCloudStreak] = useState<CoupleStreakState | null>(null);
  const [myMood, setMyMood] = useState<DailyMoodEntry | null>(null);
  const [partnerMood, setPartnerMood] = useState<DailyMoodEntry | null>(null);
  const [missYouCount, setMissYouCount] = useState(0);
  const [pulseActive, setPulseActive] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [coverEditorOpen, setCoverEditorOpen] = useState(false);

  const streakSummary = useCoupleStreak(cloudStreak);

  const syncPreview = useCallback(() => {
    const mood = loadPreviewDailyMood();
    const myStory = loadPreviewMyStory();
    const partnerStory = loadPreviewPartnerStory();
    const mineHandbook = loadPreviewMineHandbook();
    setData({
      coupleName: `Bạn & ${partnerName}`,
      resolvedPartnerName: partnerName,
      myAvatarUrl: mineHandbook.avatarDataUrl || null,
      partnerAvatarUrl: loadPreviewPartnerAvatar() || null,
      anniversaryDate: loadPreviewAnniversaryDate(),
      coverDataUrl: loadPreviewCoverDataUrl(),
      datePlans: loadPreviewDatePlans(),
      milestones: loadPreviewMilestones(),
      expenses: loadPreviewExpenses(),
      memories: loadPreviewMemories(),
      notes: loadPreviewNotes(),
    });
    setMyMood({
      uid: "preview-me",
      authorName: "Bạn",
      mood: mood.mood,
      note: mood.note,
      updatedDate: mood.date,
      updatedAtMs: Date.now(),
      storyText: myStory?.text ?? null,
      storyPhotoUrl: myStory?.photoUrl ?? null,
      storyCreatedAtMs: myStory?.createdAtMs ?? null,
      storyExpiresAtMs: myStory?.expiresAtMs ?? null,
    });
    setPartnerMood({
      uid: "preview-partner",
      authorName: partnerName,
      mood: "Bình yên",
      note: "Đang nghe nhạc nhẹ buổi chiều",
      updatedDate: mood.date,
      updatedAtMs: Date.now(),
      storyText: partnerStory.text,
      storyPhotoUrl: partnerStory.photoUrl,
      storyCreatedAtMs: partnerStory.createdAtMs,
      storyExpiresAtMs: partnerStory.expiresAtMs,
    });
    setMissYouCount(loadPreviewMissYouCount());
    setLoadingData(false);
    setLoadError(null);
  }, [partnerName]);

  const loadCloudData = useCallback(async () => {
    if (!space) return;
    setLoadingData(true);
    setLoadError(null);
    try {
      const [hero, datePlans, milestones, expenses, memories, notes, handbooks] =
        await Promise.all([
          loadCoupleHeroSettings(space.coupleId),
          loadDatePlans(space.coupleId),
          loadMilestones(space.coupleId),
          loadExpenses(space.coupleId),
          loadVisibleMemories(space.coupleId, viewerProfile.uid),
          loadVisiblePartnerNotes(space.coupleId, viewerProfile.uid),
          loadCoupleHandbooks(
            space.coupleId,
            viewerProfile.uid,
            viewerProfile.displayName
          ),
        ]);

      const realPartnerName =
        handbooks.partner?.name?.trim() || partnerName || "Người ấy";

      setData({
        coupleName: hero?.coupleName || `Bạn & ${realPartnerName}`,
        resolvedPartnerName: realPartnerName,
        myAvatarUrl: handbooks.mine?.avatarDataUrl ?? null,
        partnerAvatarUrl: handbooks.partner?.avatarDataUrl ?? null,
        anniversaryDate: hero?.anniversaryDate ?? space.anniversaryDate ?? null,
        coverDataUrl: hero?.coverDataUrl ?? null,
        datePlans,
        milestones,
        expenses,
        memories,
        notes,
      });
    } catch (err) {
      setData(emptyCloudHomeData(partnerName));
      setLoadError(
        err instanceof Error
          ? err.message
          : "Không tải được dữ liệu không gian. Vui lòng thử lại."
      );
    } finally {
      setLoadingData(false);
    }
  }, [partnerName, space, viewerProfile.displayName, viewerProfile.uid]);

  useEffect(() => {
    if (mode === "loading") {
      setLoadingData(true);
      return;
    }

    if (mode === "preview") {
      syncPreview();
      window.addEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
      return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
    }

    if (!space) {
      setData(emptyCloudHomeData(partnerName));
      setLoadingData(false);
      return;
    }

    void loadCloudData();
    const unsubMoods = subscribeCoupleMoods(
      space.coupleId,
      viewerProfile.uid,
      (res) => {
        setMyMood(res.mine);
        setPartnerMood(res.partner);
      },
      (err) => setLoadError(err.message)
    );
    const unsubStreak = subscribeCoupleStreak(
      space.coupleId,
      viewerProfile.uid,
      (s) => setCloudStreak(s),
      (err) => setLoadError(err.message)
    );
    return () => {
      unsubMoods();
      unsubStreak();
    };
  }, [loadCloudData, mode, partnerName, space, syncPreview, viewerProfile.uid]);

  const handleSaveHero = async (patch: {
    anniversaryDate: string | null;
    coverDataUrl: string | null;
  }) => {
    if (mode === "cloud" && space) {
      await updateCoupleHeroSettings(space.coupleId, patch);
      setData((prev) => ({
        ...prev,
        anniversaryDate: patch.anniversaryDate,
        coverDataUrl: patch.coverDataUrl,
      }));
      return;
    }
    if (patch.anniversaryDate) savePreviewAnniversaryDate(patch.anniversaryDate);
    savePreviewCoverDataUrl(patch.coverDataUrl);
  };

  const handleSendMissYou = async () => {
    if (readOnly) return;
    setActionError(null);
    setPulseActive(true);
    try {
      if (mode === "cloud" && space) {
        await sendCoupleMessage(
          space.coupleId,
          viewerProfile.uid,
          viewerProfile.displayName,
          { type: "miss_you", content: "Đang nhớ bạn" }
        );
        await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
        setMissYouCount((c) => c + 1);
      } else {
        setMissYouCount(incrementPreviewMissYou());
        recordPreviewStreakActivity();
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Chưa gửi được nhịp nhớ. Thử lại nhé."
      );
    } finally {
      setTimeout(() => setPulseActive(false), 650);
    }
  };

  const handleSaveMood = async (mood: string, note: string) => {
    if (mode === "cloud" && space) {
      await saveMyDailyMood(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        mood,
        note
      );
      return;
    }
    savePreviewDailyMood(mood, note);
  };

  const handleSaveStory = async (input: {
    text: string;
    photoUrl: string | null;
  }) => {
    if (mode === "cloud" && space) {
      await saveMyDailyStory(
        space.coupleId,
        viewerProfile.uid,
        viewerProfile.displayName,
        input
      );
      await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      return;
    }
    const createdAtMs = Date.now();
    savePreviewMyStory({
      text: input.text,
      photoUrl: input.photoUrl,
      createdAtMs,
      expiresAtMs: createdAtMs + 24 * 60 * 60 * 1000,
    });
    recordPreviewStreakActivity();
  };

  const handleDeleteStory = async () => {
    if (mode === "cloud" && space) {
      await clearMyDailyStory(space.coupleId, viewerProfile.uid);
      return;
    }
    savePreviewMyStory(null);
  };

  const upcomingMilestone = useMemo(() => {
    if (data.milestones.length === 0) return null;
    return [...data.milestones].sort(
      (a, b) =>
        calculateDaysUntilDate(a.milestoneDate, a.isRecurringYearly).daysRemaining -
        calculateDaysUntilDate(b.milestoneDate, b.isRecurringYearly).daysRemaining
    )[0]!;
  }, [data.milestones]);

  if (mode === "loading" || loadingData) {
    return (
      <div aria-label="Đang tải không gian" className="space-y-6">
        <div className="h-[420px] animate-pulse rounded-[28px] bg-surface-subtle" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-28 animate-pulse rounded-[22px] bg-surface-subtle" />
          <div className="h-28 animate-pulse rounded-[22px] bg-surface-subtle" />
        </div>
        <div className="h-44 animate-pulse rounded-[22px] bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadCloudData()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-[18px] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {actionError}
        </div>
      )}

      {mode === "cloud" && coupleStatus === "solo" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-surface-card p-4 shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-primary">
              Không gian của riêng bạn đã sẵn sàng
            </p>
            <p className="text-xs text-ink-secondary">
              Bạn có thể viết sổ tay, lưu kỷ niệm trước và mời người ấy ghép đôi bất cứ lúc nào.
            </p>
          </div>
          <Link
            href="/settings"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Mời người ấy</span>
          </Link>
        </div>
      )}

      <BilateralStatusBar
        myName={viewerProfile.displayName}
        partnerName={data.resolvedPartnerName}
        myAvatarUrl={data.myAvatarUrl}
        partnerAvatarUrl={data.partnerAvatarUrl}
        myMood={myMood}
        partnerMood={partnerMood}
        streak={streakSummary}
        readOnly={readOnly}
        onSaveMood={handleSaveMood}
        onSaveStory={handleSaveStory}
        onDeleteStory={handleDeleteStory}
        onOpenStreak={() => setStreakOpen(true)}
      />

      <AnniversaryCard
        coupleName={data.coupleName}
        myName={viewerProfile.displayName}
        partnerName={data.resolvedPartnerName}
        myAvatarUrl={data.myAvatarUrl}
        partnerAvatarUrl={data.partnerAvatarUrl}
        anniversaryDate={data.anniversaryDate}
        coverDataUrl={data.coverDataUrl}
        missYouCount={missYouCount}
        pulseActive={pulseActive}
        readOnly={readOnly}
        editorOpen={coverEditorOpen}
        onEditorOpenChange={setCoverEditorOpen}
        onSendMissYou={handleSendMissYou}
        onSaveHero={handleSaveHero}
      />

      <HomeDigestColumn
        nextDate={data.datePlans[0] ?? null}
        upcomingMilestone={upcomingMilestone}
        expenses={data.expenses}
        memories={data.memories}
        latestNote={data.notes[0] ?? null}
        viewerUid={viewerProfile.uid}
        partnerName={data.resolvedPartnerName}
      />

      <StreakDetailSheet
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        partnerName={data.resolvedPartnerName}
        cloudStreak={cloudStreak}
        coupleId={space?.coupleId ?? null}
        authUid={mode === "cloud" ? viewerProfile.uid : null}
        readOnly={readOnly}
      />
    </div>
  );
}
