"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus } from "lucide-react";
import { isCoupleReadOnly } from "@/lib/domain/safety";
import { useSpace } from "@/components/providers/space-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { compressImageFileToDataUrl } from "@/lib/domain/media";
import {
  DEFAULT_SPACE_BACKGROUND,
  type BackgroundPreset,
  type SpaceBackgroundConfig,
} from "@/lib/domain/theme";

const PRESET_OPTIONS: readonly {
  id: BackgroundPreset;
  label: string;
  quickLabel: string;
}[] = [
  { id: "petal", label: "Men ngọc", quickLabel: "Men ngọc" },
  { id: "gradient", label: "Chuyển nhẹ", quickLabel: "Chuyển nhẹ" },
  { id: "grain", label: "Hạt gốm", quickLabel: "Hạt gốm" },
  { id: "photo", label: "Ảnh đôi", quickLabel: "+ Ảnh nền" },
];

export function BackgroundLayer() {
  const { backgroundConfig } = useSpace();

  if (backgroundConfig.preset === "gradient") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-75"
        style={{
          backgroundImage:
            "linear-gradient(180deg, var(--surface-canvas) 0%, var(--surface-subtle) 100%)",
        }}
      />
    );
  }

  if (backgroundConfig.preset === "grain") {
    return (
      <div
        aria-hidden="true"
        className="bg-grain-pattern pointer-events-none fixed inset-0 z-0"
      />
    );
  }

  if (backgroundConfig.preset === "photo" && backgroundConfig.customPhotoDataUrl) {
    const overlayAlpha = Math.min(
      0.92,
      Math.max(0.25, backgroundConfig.tintOpacity / 100)
    );
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <Image
          src={backgroundConfig.customPhotoDataUrl}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `color-mix(in srgb, var(--surface-canvas) ${Math.round(
              overlayAlpha * 100
            )}%, transparent)`,
          }}
        />
      </div>
    );
  }

  return null;
}

export function BackgroundQuickRow({
  onOpenPicker,
}: {
  onOpenPicker: () => void;
}) {
  const { backgroundConfig, updateBackgroundConfig } = useSpace();

  const handleQuickSelect = (preset: BackgroundPreset) => {
    if (preset === "photo") {
      onOpenPicker();
      return;
    }
    void updateBackgroundConfig({ ...backgroundConfig, preset });
  };

  return (
    <div className="space-y-2.5 border-t border-border-hairline pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-ink-secondary">
          Nền không gian
        </span>
        <button
          type="button"
          onClick={onOpenPicker}
          className="min-h-[36px] text-xs font-semibold text-accent-ink hover:underline"
        >
          Tùy chỉnh chi tiết
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {PRESET_OPTIONS.map((opt) => {
          const isActive = backgroundConfig.preset === opt.id;
          const isUpload = opt.id === "photo";
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleQuickSelect(opt.id)}
              className="flex min-h-[60px] flex-col items-center gap-1.5 text-center"
            >
              <span
                className={`flex h-10 w-full items-center justify-center rounded-[10px] transition-colors ${
                  isActive
                    ? "border-2 border-accent"
                    : isUpload
                      ? "border border-dashed border-accent bg-accent-soft"
                      : "border border-border-hairline bg-surface-subtle"
                }`}
              >
                {isUpload && (
                  <ImagePlus
                    className="h-4 w-4 text-accent-ink"
                    strokeWidth={1.8}
                  />
                )}
              </span>
              <span
                className={`text-xs ${
                  isActive || isUpload
                    ? "font-semibold text-accent-ink"
                    : "text-ink-muted"
                }`}
              >
                {opt.quickLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BackgroundPickerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { mode, space, coupleStatus, backgroundConfig, updateBackgroundConfig } =
    useSpace();
  const readOnly =
    mode === "cloud" &&
    isCoupleReadOnly(coupleStatus, space?.unpairEffectiveAtMs);
  const [draft, setDraft] = useState<SpaceBackgroundConfig>(backgroundConfig);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(backgroundConfig);
      setError(null);
    }
  }, [open, backgroundConfig]);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720);
      setDraft((prev) => ({
        ...prev,
        preset: "photo",
        customPhotoDataUrl: dataUrl,
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không xử lý được ảnh đã chọn."
      );
    } finally {
      event.target.value = "";
    }
  };

  const handleApply = async () => {
    if (readOnly) return;
    setError(null);
    try {
      await updateBackgroundConfig(draft);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa lưu được nền không gian."
      );
    }
  };

  const handleReset = async () => {
    if (readOnly) return;
    setError(null);
    try {
      setDraft(DEFAULT_SPACE_BACKGROUND);
      await updateBackgroundConfig(DEFAULT_SPACE_BACKGROUND);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa đặt lại được nền mặc định."
      );
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Đổi nền không gian">
      <div className="space-y-4">
        <div className="relative h-24 overflow-hidden rounded-[14px] border border-border-hairline bg-surface-subtle">
          {draft.preset === "photo" && draft.customPhotoDataUrl && (
            <Image
              src={draft.customPhotoDataUrl}
              alt="Xem trước nền không gian"
              fill
              sizes="342px"
              className="object-cover"
            />
          )}
          <div className="relative z-10 flex h-full items-center justify-between px-4">
            <div className="rounded-[10px] border border-border-hairline bg-surface-card/95 px-3.5 py-2">
              <p className="text-xs font-medium text-ink-secondary">
                Xem trước nền không gian
              </p>
              <p className="text-sm font-semibold text-ink-primary">
                Gốm men ngọc
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white">
              <Check className="h-4 w-4" strokeWidth={2.2} />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {PRESET_OPTIONS.map((opt) => {
            const isSelected = draft.preset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, preset: opt.id }))
                }
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`relative flex h-16 w-full items-center justify-center overflow-hidden rounded-[10px] bg-surface-subtle ${
                    isSelected
                      ? "border-2 border-accent"
                      : "border border-border-hairline"
                  }`}
                >
                  {opt.id === "photo" && draft.customPhotoDataUrl ? (
                    <Image
                      src={draft.customPhotoDataUrl}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : opt.id === "photo" ? (
                    <ImagePlus className="h-4 w-4 text-accent-ink" />
                  ) : null}
                </span>
                <span
                  className={`text-xs ${
                    isSelected
                      ? "font-semibold text-accent-ink"
                      : "text-ink-secondary"
                  }`}
                >
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[10px] bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
          >
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            aria-label="Chọn ảnh nền từ thư viện"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-accent-soft px-4 py-2 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent hover:text-white"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Chọn ảnh từ thư viện</span>
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            className="min-h-[44px] rounded-[10px] border border-border-hairline bg-surface-subtle px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary"
          >
            Mặc định
          </button>
        </div>

        <div className="space-y-2 rounded-[14px] border border-border-hairline bg-surface-canvas p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink-primary">
              Độ dịu lớp phủ nền
            </span>
            <span className="font-mono tabular-nums font-semibold text-accent-ink">
              {draft.tintOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={25}
            max={90}
            value={draft.tintOpacity}
            aria-label="Độ dịu lớp phủ nền"
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                preset: "photo",
                tintOpacity: Number(e.target.value),
              }))
            }
            className="h-2 w-full cursor-pointer accent-accent"
          />
        </div>

        <button
          type="button"
          disabled={readOnly}
          onClick={() => void handleApply()}
          className="min-h-[46px] w-full rounded-[10px] bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
        >
          Áp dụng cho không gian
        </button>
      </div>
    </BottomSheet>
  );
}
