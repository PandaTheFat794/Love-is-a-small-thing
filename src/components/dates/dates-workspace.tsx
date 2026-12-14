"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { BucketMilestonePanel } from "@/components/dates/bucket-milestone-panel";
import { DatePlanList } from "@/components/dates/date-plan-list";
import { DatePlanSheet } from "@/components/dates/date-plan-sheet";
import { WeatherSuggestionsPanel } from "@/components/dates/weather-suggestions-panel";
import { useSpace } from "@/components/providers/space-provider";
import type {
  DateSuggestion,
  FirestoreBucketItem,
  FirestoreDatePlan,
  FirestoreMilestone,
  HandbookContext,
} from "@/lib/domain/dates";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import {
  createBucketItem,
  createDatePlan,
  createMilestone,
  loadBucketList,
  loadDatePlans,
  loadMilestones,
  toggleBucketItemDone,
  updateDatePlan,
} from "@/lib/firebase/dates";
import { loadCoupleHandbooks } from "@/lib/firebase/handbook";
import { createMemory } from "@/lib/firebase/memories";
import { recordCloudStreakActivity } from "@/lib/firebase/space-sync";
import {
  PREVIEW_PARTNER_HANDBOOK,
  PREVIEW_UPDATED_EVENT,
  loadPreviewBucketList,
  loadPreviewDatePlans,
  loadPreviewMemories,
  loadPreviewMilestones,
  recordPreviewStreakActivity,
  savePreviewBucketList,
  savePreviewDatePlans,
  savePreviewMemories,
  savePreviewMilestones,
} from "@/lib/preview/store";

type DatesTab = "plans" | "suggest" | "bucket" | "milestones";

const DATE_MEMORY_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'><rect width='120' height='90' rx='14' fill='%23E4ECE7'/><circle cx='60' cy='45' r='16' fill='%23B82E24'/></svg>";

function splitCommaList(value: string): string[] {
  return value
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function DatesWorkspace() {
  const { mode, space, coupleStatus, viewerProfile } = useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);

  const [tab, setTab] = useState<DatesTab>("plans");
  const [plans, setPlans] = useState<FirestoreDatePlan[]>([]);
  const [bucketList, setBucketList] = useState<FirestoreBucketItem[]>([]);
  const [milestones, setMilestones] = useState<FirestoreMilestone[]>([]);
  const [handbook, setHandbook] = useState<HandbookContext>({
    allergies: [],
    dislikes: [],
    favoriteFoods: [],
    favoriteDrinks: [],
    hobbies: [],
  });
  const [savedMemoryIds, setSavedMemoryIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const syncPreview = useCallback(() => {
    setPlans(loadPreviewDatePlans());
    setBucketList(loadPreviewBucketList());
    setMilestones(loadPreviewMilestones());
    setHandbook({
      allergies: splitCommaList(PREVIEW_PARTNER_HANDBOOK.allergies),
      dislikes: splitCommaList(PREVIEW_PARTNER_HANDBOOK.dislikes),
      favoriteFoods: splitCommaList(PREVIEW_PARTNER_HANDBOOK.foods),
      favoriteDrinks: PREVIEW_PARTNER_HANDBOOK.drinks.map((d) => d.name),
      hobbies: splitCommaList(PREVIEW_PARTNER_HANDBOOK.hobbies),
    });
    setLoading(false);
    setError(null);
  }, []);

  const loadCloud = useCallback(async () => {
    if (!space) return;
    setLoading(true);
    setError(null);
    try {
      const [loadedPlans, loadedBucket, loadedMilestones, hb] =
        await Promise.all([
          loadDatePlans(space.coupleId),
          loadBucketList(space.coupleId),
          loadMilestones(space.coupleId),
          loadCoupleHandbooks(
            space.coupleId,
            viewerProfile.uid,
            viewerProfile.displayName
          ),
        ]);
      setPlans(loadedPlans);
      setBucketList(loadedBucket);
      setMilestones(loadedMilestones);
      const targetProfile = hb.partner ?? hb.mine;
      setHandbook({
        allergies: splitCommaList(targetProfile.allergies),
        dislikes: splitCommaList(targetProfile.dislikes),
        favoriteFoods: splitCommaList(targetProfile.foods),
        favoriteDrinks: targetProfile.drinks.map((d) => d.name),
        hobbies: splitCommaList(targetProfile.hobbies),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được lịch hẹn lúc này. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [space, viewerProfile.displayName, viewerProfile.uid]);

  useEffect(() => {
    if (mode === "loading") {
      setLoading(true);
      return;
    }
    if (mode === "preview") {
      syncPreview();
      window.addEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
      return () => window.removeEventListener(PREVIEW_UPDATED_EVENT, syncPreview);
    }
    if (!space) {
      setPlans([]);
      setBucketList([]);
      setMilestones([]);
      setLoading(false);
      return;
    }
    void loadCloud();
  }, [loadCloud, mode, space, syncPreview]);

  const handleCreatePlan = async (input: {
    title: string;
    location: string;
    date: string;
    time: string;
    itinerary?: FirestoreDatePlan["itinerary"];
    checklist?: FirestoreDatePlan["checklist"];
  }) => {
    const payload = {
      title: input.title,
      location: input.location,
      date: input.date,
      time: input.time,
      statusLabel: "Đã lên lịch",
      itinerary: input.itinerary ?? [],
      checklist: input.checklist ?? [],
    };
    if (mode === "cloud" && space) {
      const created = await createDatePlan(
        space.coupleId,
        viewerProfile.uid,
        payload
      );
      setPlans((prev) => [created, ...prev]);
      return;
    }
    const created: FirestoreDatePlan = {
      id: `preview-plan-${Date.now()}`,
      createdBy: viewerProfile.uid,
      ...payload,
      createdAtMs: Date.now(),
    };
    savePreviewDatePlans([created, ...plans]);
  };

  const handleToggleChecklist = async (
    plan: FirestoreDatePlan,
    itemId: string
  ) => {
    const nextChecklist = plan.checklist.map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await updateDatePlan(space.coupleId, plan.id, { checklist: nextChecklist });
        setPlans((prev) =>
          prev.map((p) =>
            p.id === plan.id ? { ...p, checklist: nextChecklist } : p
          )
        );
        return;
      }
      savePreviewDatePlans(
        plans.map((p) =>
          p.id === plan.id ? { ...p, checklist: nextChecklist } : p
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa cập nhật được mục chuẩn bị."
      );
    }
  };

  const handleSaveAsMemory = async (plan: FirestoreDatePlan) => {
    const content = `Buổi hẹn tại ${plan.location || "điểm hẹn quen"} ngày ${plan.date}.`;
    setError(null);
    try {
      if (mode === "cloud" && space) {
        await createMemory(
          space.coupleId,
          viewerProfile.uid,
          viewerProfile.displayName,
          "",
          {
            title: plan.title,
            content,
            location: plan.location,
            images: [DATE_MEMORY_SVG],
            isPrivate: false,
          }
        );
        await recordCloudStreakActivity(space.coupleId, viewerProfile.uid);
      } else {
        const existing = loadPreviewMemories();
        savePreviewMemories([
          {
            id: `preview-mem-${Date.now()}`,
            authorId: viewerProfile.uid,
            authorName: viewerProfile.displayName,
            authorAvatar: "",
            date: plan.date.slice(5).split("-").reverse().join("/"),
            title: plan.title,
            content,
            location: plan.location,
            images: [DATE_MEMORY_SVG],
            isPrivate: false,
            reactionsByUser: {},
            comments: [],
            createdAtMs: Date.now(),
          },
          ...existing,
        ]);
        recordPreviewStreakActivity();
      }
      setSavedMemoryIds((prev) => new Set(prev).add(plan.id));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không lưu được buổi hẹn thành kỷ niệm."
      );
    }
  };

  const handleApplySuggestion = async (
    suggestion: DateSuggestion,
    date: string
  ) => {
    await handleCreatePlan({
      title: suggestion.title,
      location: suggestion.cityLabel,
      date,
      time: suggestion.itinerary[0]?.time ?? "19:00",
      itinerary: suggestion.itinerary,
      checklist: suggestion.checklist.map((text, idx) => ({
        id: `chk-${Date.now()}-${idx}`,
        text,
        done: false,
      })),
    });
  };

  const handleAddBucket = async (input: {
    title: string;
    category: string;
    note: string;
  }) => {
    if (mode === "cloud" && space) {
      const created = await createBucketItem(
        space.coupleId,
        viewerProfile.uid,
        input
      );
      setBucketList((prev) => [created, ...prev]);
      return;
    }
    savePreviewBucketList([
      {
        id: `preview-bucket-${Date.now()}`,
        createdBy: viewerProfile.uid,
        ...input,
        isDone: false,
        createdAtMs: Date.now(),
      },
      ...bucketList,
    ]);
  };

  const handleAddMilestone = async (input: {
    title: string;
    milestoneDate: string;
    isRecurringYearly: boolean;
  }) => {
    if (mode === "cloud" && space) {
      const created = await createMilestone(
        space.coupleId,
        viewerProfile.uid,
        input
      );
      setMilestones((prev) => [created, ...prev]);
      return;
    }
    savePreviewMilestones([
      {
        id: `preview-ms-${Date.now()}`,
        createdBy: viewerProfile.uid,
        ...input,
        createdAtMs: Date.now(),
      },
      ...milestones,
    ]);
  };

  if (mode === "loading" || loading) {
    return (
      <div aria-label="Đang tải lịch hẹn" className="space-y-4">
        <div className="h-12 w-56 animate-pulse rounded-full bg-surface-subtle" />
        <div className="h-72 animate-pulse rounded-[24px] bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-sans text-[22px] font-bold tracking-[-0.02em] text-ink-primary">
            Lịch hẹn & Mốc nhớ
          </h1>
          <p className="mt-0.5 truncate text-xs text-ink-secondary">
            Lịch hẹn, gợi ý thời tiết và ngày đặc biệt.
          </p>
        </div>

        <button
          type="button"
          disabled={readOnly}
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(225,29,72,0.24)] transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Lên lịch</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadCloud()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Mục hẹn hò"
        className="grid w-full grid-cols-4 rounded-full bg-surface-subtle p-1"
      >
        {(
          [
            ["plans", "Lịch hẹn"],
            ["suggest", "Gợi ý"],
            ["bucket", "Muốn làm"],
            ["milestones", "Mốc nhớ"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-[38px] rounded-full px-2 py-1.5 text-xs font-semibold transition-all ${
              tab === id
                ? "bg-surface-card text-ink-primary shadow-sm"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "plans" && (
        <DatePlanList
          plans={plans}
          readOnly={readOnly}
          onToggleChecklist={handleToggleChecklist}
          onSaveAsMemory={handleSaveAsMemory}
          savedMemoryIds={savedMemoryIds}
        />
      )}

      {tab === "suggest" && (
        <WeatherSuggestionsPanel
          handbook={handbook}
          readOnly={readOnly}
          onApplySuggestion={handleApplySuggestion}
        />
      )}

      {(tab === "bucket" || tab === "milestones") && (
        <BucketMilestonePanel
          modeTab={tab}
          bucketList={bucketList}
          milestones={milestones}
          readOnly={readOnly}
          onAddBucket={handleAddBucket}
          onToggleBucket={(item) => {
            const nextDone = !item.isDone;
            setError(null);
            if (mode === "preview") {
              savePreviewBucketList(
                bucketList.map((b) =>
                  b.id === item.id ? { ...b, isDone: nextDone } : b
                )
              );
              return;
            }
            if (!space || readOnly) return;
            setBucketList((prev) =>
              prev.map((b) =>
                b.id === item.id ? { ...b, isDone: nextDone } : b
              )
            );
            void toggleBucketItemDone(space.coupleId, item.id, nextDone).catch(
              (err) => {
                setBucketList((prev) =>
                  prev.map((b) =>
                    b.id === item.id ? { ...b, isDone: item.isDone } : b
                  )
                );
                setError(
                  err instanceof Error
                    ? err.message
                    : "Không cập nhật được mục muốn làm."
                );
              }
            );
          }}
          onAddMilestone={handleAddMilestone}
        />
      )}

      <DatePlanSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        readOnly={readOnly}
        onCreate={handleCreatePlan}
      />
    </div>
  );
}
