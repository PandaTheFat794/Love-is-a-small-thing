"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Check, ImagePlus } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";
import {
  saveCoupleBackgroundConfig,
  subscribeCoupleBackgroundConfig,
} from "@/lib/firebase/space-sync";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";
import {
  DEFAULT_SPACE_BACKGROUND,
  loadSpaceBackground,
  resetSpaceBackground,
  saveSpaceBackground,
  SPACE_BG_UPDATED_EVENT,
  type BackgroundPreset,
  type SpaceBackgroundConfig,
} from "@/lib/theme/space-background";

const PRESET_OPTIONS: readonly {
  id: BackgroundPreset;
  label: string;
  quickLabel: string;
}[] = [
  { id: "petal", label: "Cánh hoa", quickLabel: "Cánh hoa" },
  { id: "gradient", label: "Hồng đào", quickLabel: "Chuyển sắc" },
  { id: "grain", label: "Giấy kem", quickLabel: "Hạt giấy" },
  { id: "photo", label: "Ảnh đôi", quickLabel: "+ Ảnh nền" },
];

export function BackgroundLayer() {
  const [config, setConfig] = useState<SpaceBackgroundConfig>(
    DEFAULT_SPACE_BACKGROUND
  );

  useEffect(() => {
    setConfig(loadSpaceBackground());
    const handleUpdate = (event: Event) => {
      const custom = event as CustomEvent<SpaceBackgroundConfig>;
      if (custom.detail) {
        setConfig(custom.detail);
      } else {
        setConfig(loadSpaceBackground());
      }
    };
    window.addEventListener(SPACE_BG_UPDATED_EVENT, handleUpdate);

    const auth = getFirebaseAuth();
    let unsubCloud: (() => void) | null = null;
    const unsubAuth =
      isFirebaseConfigured() && auth
        ? onAuthStateChanged(auth, async (user) => {
            if (unsubCloud) {
              unsubCloud();
              unsubCloud = null;
            }
            if (!user) return;
            const space = await getUserSpace(user.uid);
            if (!space) return;
            unsubCloud = subscribeCoupleBackgroundConfig(
              space.coupleId,
              (cloudCfg) => {
                setConfig(cloudCfg);
                saveSpaceBackground(cloudCfg);
              }
            );
          })
        : undefined;

    return () => {
      window.removeEventListener(SPACE_BG_UPDATED_EVENT, handleUpdate);
      if (unsubCloud) unsubCloud();
      if (unsubAuth) unsubAuth();
    };
  }, []);

  if (config.preset === "gradient") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            "linear-gradient(180deg, #FFF7F9 0%, #FCE9F0 48%, #F7D4E0 100%)",
        }}
      />
    );
  }

  if (config.preset === "grain") {
    return (
      <div
        aria-hidden="true"
        className="bg-grain-pattern pointer-events-none absolute inset-0 z-0"
      />
    );
  }

  if (config.preset === "photo") {
    const photoSrc = config.customPhotoDataUrl || "/images/demo/hero-sunset.jpg";
    const overlayAlpha = Math.min(0.92, Math.max(0.25, config.tintOpacity / 100));
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <Image
          src={photoSrc}
          alt=""
          fill
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-cover"
        />
        <div
          className="absolute inset-0 backdrop-blur-[2px]"
          style={{
            backgroundColor: `rgba(252, 239, 243, ${overlayAlpha.toFixed(2)})`,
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
  const [config, setConfig] = useState<SpaceBackgroundConfig>(
    DEFAULT_SPACE_BACKGROUND
  );

  useEffect(() => {
    setConfig(loadSpaceBackground());
    const sync = () => setConfig(loadSpaceBackground());
    window.addEventListener(SPACE_BG_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SPACE_BG_UPDATED_EVENT, sync);
  }, []);

  const handleQuickSelect = (preset: BackgroundPreset) => {
    if (preset === "photo") {
      onOpenPicker();
      return;
    }
    const next: SpaceBackgroundConfig = { ...config, preset };
    setConfig(next);
    saveSpaceBackground(next);
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (user && isFirebaseConfigured()) {
      void getUserSpace(user.uid).then((space) => {
        if (space) void saveCoupleBackgroundConfig(space.coupleId, next);
      });
    }
  };

  return (
    <div className="space-y-2.5 border-t border-paper-border pt-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Nền không gian
        </span>
        <button
          type="button"
          onClick={onOpenPicker}
          className="text-xs font-semibold text-accent hover:underline"
        >
          Tùy chỉnh chi tiết
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {PRESET_OPTIONS.map((opt) => {
          const isActive = config.preset === opt.id;
          const isUpload = opt.id === "photo";
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleQuickSelect(opt.id)}
              className="flex flex-col items-center gap-1.5 text-center"
            >
              <span
                className={`flex h-10 w-full items-center justify-center rounded-xl transition-all ${
                  isActive
                    ? "border-2 border-accent"
                    : isUpload
                      ? "border border-dashed border-accent/70 bg-accent-soft/50"
                      : "border border-paper-border"
                }`}
                style={
                  opt.id === "gradient"
                    ? {
                        backgroundImage:
                          "linear-gradient(180deg, #FFF4F7 0%, #F6CBD9 100%)",
                      }
                    : opt.id === "grain"
                      ? { backgroundColor: "#FBF2EC" }
                      : opt.id === "petal"
                        ? { backgroundColor: "#FCEFF3" }
                        : undefined
                }
              >
                {isUpload && (
                  <ImagePlus className="h-4 w-4 text-accent" strokeWidth={1.8} />
                )}
              </span>
              <span
                className={`text-[11px] ${
                  isActive || isUpload
                    ? "font-semibold text-accent"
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
  const [draft, setDraft] = useState<SpaceBackgroundConfig>(
    DEFAULT_SPACE_BACKGROUND
  );
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(loadSpaceBackground());
    }
  }, [open]);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.78);
      setDraft((prev) => ({
        ...prev,
        preset: "photo",
        customPhotoDataUrl: dataUrl,
      }));
    } catch {
      // Ignore invalid image files
    } finally {
      event.target.value = "";
    }
  };

  const handleApply = () => {
    saveSpaceBackground(draft);
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (user && isFirebaseConfigured()) {
      void getUserSpace(user.uid).then((space) => {
        if (space) void saveCoupleBackgroundConfig(space.coupleId, draft);
      });
    }
    onClose();
  };

  const handleReset = () => {
    const fresh = resetSpaceBackground();
    setDraft(fresh);
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (user && isFirebaseConfigured()) {
      void getUserSpace(user.uid).then((space) => {
        if (space) void saveCoupleBackgroundConfig(space.coupleId, fresh);
      });
    }
  };

  const previewPhoto = draft.customPhotoDataUrl || "/images/demo/hero-sunset.jpg";

  return (
    <BottomSheet open={open} onClose={onClose} title="Đổi nền không gian">
      <div className="space-y-4">
        {/* Live Preview Banner */}
        <div className="relative h-24 overflow-hidden rounded-[20px] border border-paper-border">
          {draft.preset === "photo" ? (
            <>
              <Image
                src={previewPhoto}
                alt="Xem trước nền không gian"
                fill
                sizes="342px"
                className="object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: `rgba(252, 239, 243, ${(draft.tintOpacity / 100).toFixed(2)})`,
                }}
              />
            </>
          ) : (
            <div
              className="absolute inset-0"
              style={
                draft.preset === "gradient"
                  ? {
                      backgroundImage:
                        "linear-gradient(180deg, #FFF4F7 0%, #F6CBD9 100%)",
                    }
                  : draft.preset === "grain"
                    ? { backgroundColor: "#FBF2EC" }
                    : { backgroundColor: "#FCEFF3" }
              }
            />
          )}

          <div className="relative z-10 flex h-full items-center justify-between px-4">
            <div className="rounded-2xl border border-paper-border bg-paper-surface/92 px-3.5 py-2 shadow-xs backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-accent">
                Xem trước nền không gian
              </p>
              <p className="font-display text-sm font-semibold text-ink-primary">
                318 ngày · Bạn & Minh Anh
              </p>
            </div>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
              <Check className="h-4 w-4" strokeWidth={2.2} />
            </span>
          </div>
        </div>

        {/* 4 Preset Cards */}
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
                  className={`relative h-20 w-full overflow-hidden rounded-2xl transition-all ${
                    isSelected
                      ? "border-2 border-accent shadow-xs"
                      : "border border-paper-border"
                  }`}
                  style={
                    opt.id === "petal"
                      ? { backgroundColor: "#FCEFF3" }
                      : opt.id === "gradient"
                        ? {
                            backgroundImage:
                              "linear-gradient(180deg, #FFF4F7 0%, #F6CBD9 100%)",
                          }
                        : opt.id === "grain"
                          ? { backgroundColor: "#FBF2EC" }
                          : undefined
                  }
                >
                  {opt.id === "photo" && (
                    <Image
                      src={previewPhoto}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span
                  className={`text-xs ${
                    isSelected
                      ? "font-semibold text-accent"
                      : "text-ink-secondary"
                  }`}
                >
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Upload / Reset */}
        <div className="flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            aria-label="Chọn ảnh nền từ thư viện"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Chọn ảnh từ thư viện</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl bg-paper-soft px-4 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Mặc định
          </button>
        </div>

        {/* Tint Opacity Slider */}
        <div className="space-y-2 rounded-2xl border border-paper-border bg-paper-bg/70 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink-primary">
              Độ dịu lớp phủ nền (giữ rõ chữ)
            </span>
            <span className="tabular-nums font-bold text-accent">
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
          onClick={handleApply}
          className="w-full rounded-full bg-accent py-3 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
        >
          Áp dụng cho không gian
        </button>
      </div>
    </BottomSheet>
  );
}
