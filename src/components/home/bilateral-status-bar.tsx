"use client";

import { useRef, useState } from "react";
import { CalendarPlus, Flame, Heart, ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { compressImageFileToDataUrl } from "@/lib/domain/media";
import type { StreakSummary } from "@/lib/domain/streak";
import {
  hasActiveStory,
  type DailyMoodEntry,
} from "@/lib/firebase/space-sync";

const MOOD_PRESETS = [
  "Vui vẻ",
  "Bình yên",
  "Nhớ bạn",
  "Hào hứng",
  "Hơi mệt",
] as const;

interface BilateralStatusBarProps {
  myName: string;
  partnerName: string;
  myAvatarUrl?: string | null;
  partnerAvatarUrl?: string | null;
  myMood: DailyMoodEntry | null;
  partnerMood: DailyMoodEntry | null;
  streak: StreakSummary;
  readOnly: boolean;
  onSaveMood: (mood: string, note: string) => Promise<void>;
  onSaveStory: (input: { text: string; photoUrl: string | null }) => Promise<void>;
  onDeleteStory: () => Promise<void>;
  onOpenStreak: () => void;
}

function formatRemainingHours(expiresAtMs?: number | null): string {
  if (!expiresAtMs) return "Hiển thị trong 24 giờ";
  const diffMs = expiresAtMs - Date.now();
  if (diffMs <= 0) return "Sắp hết hạn";
  const hours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
  return `Còn ${hours} giờ`;
}

function StoryAvatar({
  src,
  name,
}: {
  src?: string | null;
  name: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="h-full w-full rounded-full object-cover"
      />
    );
  }
  const initial = name.trim().charAt(0).toUpperCase() || "B";
  return (
    <span
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center rounded-full bg-surface-subtle text-sm font-bold text-ink-secondary"
    >
      {initial}
    </span>
  );
}

export function BilateralStatusBar({
  myName,
  partnerName,
  myAvatarUrl,
  partnerAvatarUrl,
  myMood,
  partnerMood,
  streak,
  readOnly,
  onSaveMood,
  onSaveStory,
  onDeleteStory,
  onOpenStreak,
}: BilateralStatusBarProps) {
  const [editing, setEditing] = useState(false);
  const [partnerSheetOpen, setPartnerSheetOpen] = useState(false);
  const [myStoryViewerOpen, setMyStoryViewerOpen] = useState(false);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState(myMood?.mood || "Vui vẻ");
  const [note, setNote] = useState(myMood?.note || "");
  const [saving, setSaving] = useState(false);
  const [moodError, setMoodError] = useState<string | null>(null);

  const [storyText, setStoryText] = useState("");
  const [storyPhotoUrl, setStoryPhotoUrl] = useState<string | null>(null);
  const [savingStory, setSavingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const storyFileRef = useRef<HTMLInputElement | null>(null);

  const myHasStory = hasActiveStory(myMood);
  const partnerHasStory = hasActiveStory(partnerMood);

  const openMoodEditor = () => {
    setSelectedMood(myMood?.mood || "Vui vẻ");
    setNote(myMood?.note || "");
    setMoodError(null);
    setEditing(true);
  };

  const openMyAvatar = () => {
    if (myHasStory) {
      setMyStoryViewerOpen(true);
      return;
    }
    if (!readOnly) {
      openMoodEditor();
    }
  };

  const openStoryComposer = () => {
    setStoryText("");
    setStoryPhotoUrl(null);
    setStoryError(null);
    setStoryComposerOpen(true);
  };

  const handleStoryPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setStoryError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 960);
      setStoryPhotoUrl(compressed);
    } catch (err) {
      setStoryError(
        err instanceof Error ? err.message : "Không thể nén ảnh cho tin 24h."
      );
    }
  };

  const handleStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || savingStory) return;
    const trimmed = storyText.trim();
    if (!trimmed && !storyPhotoUrl) {
      setStoryError("Hãy viết vài chữ hoặc chọn một tấm ảnh.");
      return;
    }
    setSavingStory(true);
    setStoryError(null);
    try {
      await onSaveStory({ text: trimmed, photoUrl: storyPhotoUrl });
      setStoryComposerOpen(false);
    } catch (err) {
      setStoryError(
        err instanceof Error ? err.message : "Chưa đăng được tin 24h lúc này."
      );
    } finally {
      setSavingStory(false);
    }
  };

  const handleDeleteStory = async () => {
    if (readOnly || savingStory) return;
    setSavingStory(true);
    try {
      await onDeleteStory();
      setMyStoryViewerOpen(false);
    } finally {
      setSavingStory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setMoodError(null);
    try {
      await onSaveMood(selectedMood, note.trim());
      setEditing(false);
    } catch (err) {
      setMoodError(
        err instanceof Error ? err.message : "Chưa lưu được tâm trạng hôm nay."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Trạng thái hai người hôm nay" className="pt-0.5">
      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          disabled={readOnly && !myHasStory}
          onClick={openMyAvatar}
          aria-label={
            myHasStory
              ? "Xem tin 24h hoặc cập nhật tâm trạng hôm nay"
              : "Cập nhật tâm trạng hôm nay"
          }
          className="group flex min-w-0 flex-col items-center gap-1.5 text-center disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            className={`relative block h-16 w-16 rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
              myHasStory ? "story-ring-active" : "bg-border-hairline"
            }`}
          >
            <span className="block h-full w-full overflow-hidden rounded-full bg-surface-canvas p-[2px]">
              <StoryAvatar src={myAvatarUrl} name={myName} />
            </span>
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-ink-primary shadow-sm"
            >
              <Pencil className="h-2.5 w-2.5" strokeWidth={2} />
            </span>
          </span>
          <span className="w-full min-w-0">
            <span className="block truncate text-[12px] font-semibold leading-tight text-ink-primary">
              {myName === "Bạn" ? "Bạn" : myName}
            </span>
            <span className="mt-0.5 block truncate text-[11px] leading-tight text-ink-secondary">
              {myHasStory ? "Có tin 24h" : myMood?.mood || "Chọn mood"}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPartnerSheetOpen(true)}
          aria-label={
            partnerHasStory
              ? `Xem tin 24h và tâm trạng của ${partnerName}`
              : `Xem tâm trạng của ${partnerName}`
          }
          className="group flex min-w-0 flex-col items-center gap-1.5 text-center"
        >
          <span
            className={`relative block h-16 w-16 rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
              partnerHasStory ? "story-ring-active" : "bg-border-hairline"
            }`}
          >
            <span className="block h-full w-full overflow-hidden rounded-full bg-surface-canvas p-[2px]">
              <StoryAvatar src={partnerAvatarUrl} name={partnerName} />
            </span>
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-border-hairline bg-surface-card shadow-sm"
            >
              <Heart className="h-2.5 w-2.5 fill-accent text-accent" />
            </span>
          </span>
          <span className="w-full min-w-0">
            <span className="block truncate text-[12px] font-semibold leading-tight text-ink-primary">
              {partnerName}
            </span>
            <span className="mt-0.5 block truncate text-[11px] leading-tight text-ink-secondary">
              {partnerMood?.mood || "Đang chờ"}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenStreak}
          aria-label={`Chuỗi giữ lửa ${streak.days} ngày`}
          className="group flex min-w-0 flex-col items-center gap-1.5 text-center"
        >
          <span
            className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border transition-transform group-active:scale-95 ${
              streak.isActiveToday
                ? "border-ochre/25 bg-ochre-soft text-ochre"
                : "border-border-hairline bg-surface-subtle text-ink-secondary"
            }`}
          >
            <Flame
              className={`h-4 w-4 ${
                streak.isActiveToday ? "fill-ochre text-ochre" : ""
              }`}
              strokeWidth={2}
            />
            <span className="font-mono tabular-nums mt-0.5 text-sm font-bold leading-none">
              {streak.days}
            </span>
          </span>
          <span className="w-full min-w-0">
            <span className="block truncate text-[12px] font-semibold leading-tight text-ink-primary">
              Giữ lửa
            </span>
            <span className="tabular-nums mt-0.5 block truncate text-[11px] leading-tight text-ink-secondary">
              {streak.days} ngày
            </span>
          </span>
        </button>

        <button
          type="button"
          disabled={readOnly}
          onClick={openStoryComposer}
          aria-label="Đăng tin 24h"
          className="group flex min-w-0 flex-col items-center gap-1.5 text-center disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-border-strong bg-surface-card text-ink-secondary transition-colors group-hover:border-accent/50 group-hover:text-accent group-active:scale-95">
            <Plus className="h-5 w-5" strokeWidth={1.85} />
          </span>
          <span className="w-full min-w-0">
            <span className="block truncate text-[12px] font-semibold leading-tight text-ink-primary">
              Tin 24h
            </span>
            <span className="mt-0.5 block truncate text-[11px] leading-tight text-ink-secondary">
              Đăng tin
            </span>
          </span>
        </button>
      </div>

      <BottomSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Tâm trạng hôm nay"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {MOOD_PRESETS.map((preset) => {
              const active = selectedMood === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSelectedMood(preset)}
                  className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-accent text-white"
                      : "bg-surface-subtle text-ink-primary hover:bg-border-hairline"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="daily-mood-note"
              className="block text-xs font-medium text-ink-secondary"
            >
              Ghi chú ngắn
            </label>
            <input
              id="daily-mood-note"
              type="text"
              value={note}
              maxLength={120}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Hôm nay bạn đang thấy thế nào..."
              aria-label="Lời nhắn tâm trạng hôm nay"
              className="min-h-[44px] w-full rounded-[12px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:outline-none"
            />
          </div>

          {moodError && (
            <p role="alert" className="text-xs text-danger">
              {moodError}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="submit"
              disabled={saving || readOnly}
              className="min-h-[46px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-ink-muted"
            >
              {saving ? "Đang lưu..." : "Lưu tâm trạng"}
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                setEditing(false);
                openStoryComposer();
              }}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-border-hairline bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink-primary hover:bg-border-hairline"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-accent" />
              <span>Hoặc đăng tin 24h</span>
            </button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet
        open={myStoryViewerOpen}
        onClose={() => setMyStoryViewerOpen(false)}
        title="Tin 24h của bạn"
      >
        <div className="space-y-4">
          {myMood?.storyPhotoUrl && (
            <div className="overflow-hidden rounded-[20px] bg-surface-subtle">
              <img
                src={myMood.storyPhotoUrl}
                alt="Tin 24h của bạn"
                className="max-h-[320px] w-full object-cover"
              />
            </div>
          )}
          {myMood?.storyText && (
            <p className="rounded-[16px] bg-surface-subtle p-4 text-sm leading-relaxed text-ink-primary">
              {myMood.storyText}
            </p>
          )}
          <p className="text-xs text-ink-secondary">
            {formatRemainingHours(myMood?.storyExpiresAtMs)} · Tâm trạng:{" "}
            <strong className="text-ink-primary">
              {myMood?.mood || "Vui vẻ"}
            </strong>
          </p>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                setMyStoryViewerOpen(false);
                openMoodEditor();
              }}
              className="min-h-[40px] rounded-full border border-border-hairline bg-surface-subtle px-3 text-xs font-semibold text-ink-primary"
            >
              Đổi tâm trạng
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                setMyStoryViewerOpen(false);
                openStoryComposer();
              }}
              className="min-h-[40px] rounded-full bg-accent px-3 text-xs font-semibold text-white"
            >
              Đăng tin mới
            </button>
            <button
              type="button"
              disabled={readOnly || savingStory}
              onClick={() => void handleDeleteStory()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full bg-danger-soft px-3 text-xs font-semibold text-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa tin</span>
            </button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={storyComposerOpen}
        onClose={() => setStoryComposerOpen(false)}
        title="Đăng tin 24h"
      >
        <form onSubmit={(e) => void handleStorySubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="daily-story-text"
              className="block text-xs font-medium text-ink-secondary"
            >
              Khoảnh khắc ngắn hôm nay (tự ẩn sau 24 giờ)
            </label>
            <textarea
              id="daily-story-text"
              rows={3}
              maxLength={160}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="Đang làm gì đó hoặc muốn nhắn một điều ngắn gọn..."
              className="w-full rounded-[14px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink-primary focus:border-accent focus:outline-none"
            />
          </div>

          <input
            ref={storyFileRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleStoryPhotoPick(e)}
            className="sr-only"
          />

          {storyPhotoUrl ? (
            <div className="relative overflow-hidden rounded-[18px] bg-surface-subtle">
              <img
                src={storyPhotoUrl}
                alt="Ảnh xem trước cho tin 24h"
                className="max-h-56 w-full object-cover"
              />
              <button
                type="button"
                aria-label="Gỡ ảnh tin 24h"
                onClick={() => setStoryPhotoUrl(null)}
                className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={readOnly}
              onClick={() => storyFileRef.current?.click()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-border-strong bg-surface-subtle/60 px-4 py-2 text-xs font-semibold text-ink-primary hover:border-accent"
            >
              <ImagePlus className="h-4 w-4 text-accent" />
              <span>Thêm ảnh vào tin 24h (không bắt buộc)</span>
            </button>
          )}

          {storyError && (
            <p role="alert" className="text-xs text-danger">
              {storyError}
            </p>
          )}

          <button
            type="submit"
            disabled={savingStory || readOnly}
            className="min-h-[46px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-ink-muted"
          >
            {savingStory ? "Đang đăng..." : "Đăng tin (hiển thị 24h)"}
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={partnerSheetOpen}
        onClose={() => setPartnerSheetOpen(false)}
        title={`Hôm nay của ${partnerName}`}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span
              className={`block h-14 w-14 shrink-0 rounded-full p-[2px] ${
                partnerHasStory ? "story-ring-active" : "bg-border-hairline"
              }`}
            >
              <span className="block h-full w-full overflow-hidden rounded-full bg-surface-card p-[2px]">
                <StoryAvatar src={partnerAvatarUrl} name={partnerName} />
              </span>
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-ink-primary">
                {partnerMood?.mood || "Chưa cập nhật hôm nay"}
              </p>
              <p className="text-xs text-ink-secondary">
                {partnerHasStory
                  ? `Tin 24h · ${formatRemainingHours(partnerMood?.storyExpiresAtMs)}`
                  : streak.partnerDoneToday
                    ? "Đã tương tác giữ lửa hôm nay"
                    : "Chờ người ấy chạm một nhịp trong ngày"}
              </p>
            </div>
          </div>

          {partnerHasStory && (
            <div className="space-y-2.5 rounded-[20px] border border-border-hairline bg-surface-card p-3">
              {partnerMood?.storyPhotoUrl && (
                <div className="overflow-hidden rounded-[14px] bg-surface-subtle">
                  <img
                    src={partnerMood.storyPhotoUrl}
                    alt={`Tin 24h của ${partnerName}`}
                    className="max-h-72 w-full object-cover"
                  />
                </div>
              )}
              {partnerMood?.storyText && (
                <p className="px-1 text-sm leading-relaxed text-ink-primary">
                  {partnerMood.storyText}
                </p>
              )}
            </div>
          )}

          <p className="rounded-[16px] bg-surface-subtle p-4 text-sm leading-relaxed text-ink-primary">
            {partnerMood?.note ||
              "Lời nhắn trong ngày của người ấy sẽ hiện tại đây ngay khi được cập nhật."}
          </p>
        </div>
      </BottomSheet>
    </section>
  );
}
