"use client";

import { useRef, useState } from "react";
import { CalendarHeart, Camera, Heart, Pencil, Trash2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { calculateLoveDays } from "@/lib/domain/dates";
import { compressImageFileToDataUrl } from "@/lib/domain/media";

interface AnniversaryCardProps {
  coupleName: string;
  myName: string;
  partnerName: string;
  myAvatarUrl?: string | null;
  partnerAvatarUrl?: string | null;
  anniversaryDate: string | null;
  coverDataUrl: string | null;
  missYouCount: number;
  pulseActive: boolean;
  readOnly: boolean;
  editorOpen?: boolean;
  onEditorOpenChange?: (open: boolean) => void;
  onSendMissYou: () => Promise<void>;
  onSaveHero: (patch: {
    anniversaryDate: string | null;
    coverDataUrl: string | null;
  }) => Promise<void>;
}

export function AnniversaryCard({
  coupleName,
  partnerName,
  anniversaryDate,
  coverDataUrl,
  missYouCount,
  pulseActive,
  readOnly,
  editorOpen,
  onEditorOpenChange,
  onSendMissYou,
  onSaveHero,
}: AnniversaryCardProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const sheetOpen = editorOpen ?? internalOpen;
  const setSheetOpen = (open: boolean) => {
    setInternalOpen(open);
    onEditorOpenChange?.(open);
  };

  const [draftDate, setDraftDate] = useState(anniversaryDate ?? "");
  const [draftCover, setDraftCover] = useState<string | null>(coverDataUrl);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loveInfo = anniversaryDate ? calculateLoveDays(anniversaryDate) : null;

  const openEditor = () => {
    setDraftDate(anniversaryDate ?? "");
    setDraftCover(coverDataUrl);
    setFormError(null);
    setSheetOpen(true);
  };

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 960);
      setDraftCover(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không thể nén ảnh bìa lúc này."
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setFormError(null);
    try {
      await onSaveHero({
        anniversaryDate: draftDate.trim() || null,
        coverDataUrl: draftCover,
      });
      setSheetOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không lưu được thông tin trang bìa."
      );
    } finally {
      setSaving(false);
    }
  };

  const missYouButton = (
    <div className="relative mt-3">
      {pulseActive && (
        <span
          aria-hidden="true"
          className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
        />
      )}
      <button
        type="button"
        disabled={readOnly}
        onClick={() => void onSendMissYou()}
        aria-label="Gửi tín hiệu đang nhớ bạn"
        className="relative flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(225,29,72,0.26)] transition-all hover:bg-accent-hover active:scale-[0.985] disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted disabled:shadow-none"
      >
        <Heart
          className={`h-4 w-4 ${pulseActive ? "fill-current scale-110" : "fill-current"}`}
        />
        <span>{pulseActive ? `Đã gửi tới ${partnerName}!` : "Đang nhớ bạn"}</span>
        {missYouCount > 0 && (
          <span className="font-mono tabular-nums rounded-full bg-white/20 px-2 py-0.5 text-xs">
            {missYouCount}
          </span>
        )}
      </button>
    </div>
  );

  return (
    <>
      <section aria-label="Khoảnh khắc đếm ngày yêu">
        {coverDataUrl ? (
          <div className="relative aspect-[5/4] max-h-[280px] w-full overflow-hidden rounded-[28px] bg-surface-subtle shadow-[0_12px_32px_rgba(17,24,39,0.10)]">
            <img
              src={coverDataUrl}
              alt={`Ảnh bìa của ${coupleName}`}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
            />

            <div className="absolute bottom-3.5 left-3.5 right-24 flex items-center">
              {loveInfo ? (
                <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-black/55 px-3.5 py-2 text-white backdrop-blur-md">
                  <Heart className="h-3.5 w-3.5 shrink-0 fill-white text-white" />
                  <h1 className="truncate text-[13px] font-semibold tracking-[-0.01em] tabular-nums">
                    {loveInfo.daysTogether} ngày bên nhau
                    <span className="font-normal text-white/80"> · Hôm nay</span>
                  </h1>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={openEditor}
                  className="inline-flex max-w-full items-center gap-2 rounded-full bg-black/55 px-3.5 py-2 text-left text-white backdrop-blur-md disabled:opacity-60"
                >
                  <CalendarHeart className="h-3.5 w-3.5 shrink-0" />
                  <h1 className="truncate text-[13px] font-semibold">
                    Chọn ngày bắt đầu yêu
                  </h1>
                </button>
              )}
            </div>

            <div className="absolute right-3.5 bottom-3.5 flex items-center gap-1.5">
              <button
                type="button"
                disabled={readOnly}
                onClick={openEditor}
                aria-label="Tùy chỉnh ảnh bìa và ngày yêu"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil className="h-4 w-4" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => void onSendMissYou()}
                aria-label="Thả tim nhanh"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Heart
                  className={`h-4 w-4 ${pulseActive ? "fill-white" : ""}`}
                  strokeWidth={1.9}
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[28px] border border-border-hairline bg-surface-card p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                {loveInfo ? (
                  <>
                    <h1 className="text-[28px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums">
                      {loveInfo.daysTogether} ngày bên nhau
                    </h1>
                    <p className="text-xs text-ink-secondary">
                      Bắt đầu {loveInfo.anniversaryLabel} · {loveInfo.nextMilestoneLabel}
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-[22px] font-bold tracking-[-0.02em] text-ink-primary">
                      Không gian của bạn &amp; {partnerName}
                    </h1>
                    <p className="text-xs text-ink-secondary">
                      Chưa đặt mốc kỷ niệm.{" "}
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={openEditor}
                        className="font-semibold text-accent-ink underline underline-offset-4 disabled:opacity-50"
                      >
                        Chọn ngày bắt đầu yêu
                      </button>
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={readOnly}
                onClick={openEditor}
                aria-label="Tùy chỉnh ảnh bìa và ngày yêu"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-primary transition-colors hover:bg-border-hairline disabled:opacity-50"
              >
                <Camera className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>

            <button
              type="button"
              disabled={readOnly}
              onClick={openEditor}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Thêm ảnh bìa chung của hai người</span>
            </button>
          </div>
        )}

        {missYouButton}
      </section>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Tùy chỉnh trang bìa"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="hero-anniversary-date"
              className="block text-sm font-semibold text-ink-primary"
            >
              Ngày bắt đầu yêu
            </label>
            <input
              id="hero-anniversary-date"
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[12px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-ink-primary">
              Ảnh bìa trang chủ
            </span>
            {draftCover && (
              <div className="overflow-hidden rounded-[16px] bg-surface-subtle">
                <img
                  src={draftCover}
                  alt="Xem trước ảnh bìa"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleCoverPick(e)}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-border-strong bg-surface-card px-4 py-2 text-sm font-medium text-ink-primary hover:bg-surface-subtle"
              >
                <Camera className="h-4 w-4" strokeWidth={1.75} />
                <span>Đổi ảnh bìa</span>
              </button>
              {draftCover && (
                <button
                  type="button"
                  onClick={() => setDraftCover(null)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-surface-subtle px-3.5 py-2 text-sm font-medium text-ink-secondary hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Gỡ ảnh</span>
                </button>
              )}
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-[12px] bg-danger-soft px-3 py-2 text-xs text-danger"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || readOnly}
            className="min-h-[46px] w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
          >
            {saving ? "Đang lưu..." : "Lưu trang bìa"}
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
