"use client";

import { useEffect, useState } from "react";

export type PaletteId = "rosewater" | "sunset" | "twilight" | "burgundy";

export const PALETTES: readonly {
  id: PaletteId;
  label: string;
  swatchFrom: string;
  swatchTo: string;
  isDefault?: boolean;
}[] = [
  {
    id: "rosewater",
    label: "Hồng dâu",
    swatchFrom: "#C9355B",
    swatchTo: "#E6627A",
    isDefault: true,
  },
  {
    id: "sunset",
    label: "Hoàng hôn",
    swatchFrom: "#DF4B3D",
    swatchTo: "#F28B63",
  },
  {
    id: "twilight",
    label: "Oải hương",
    swatchFrom: "#7B3FD1",
    swatchTo: "#DF4B82",
  },
  {
    id: "burgundy",
    label: "Rượu vang",
    swatchFrom: "#7A1638",
    swatchTo: "#B83058",
  },
];

const STORAGE_KEY = "smallthing_preview_palette";

function isValidPalette(value: string | null): value is PaletteId {
  return PALETTES.some((p) => p.id === value);
}

function readSavedPalette(): PaletteId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isValidPalette(saved) ? saved : "rosewater";
  } catch {
    return "rosewater";
  }
}

export function ThemeSync() {
  useEffect(() => {
    document.documentElement.dataset.theme = readSavedPalette();
  }, []);

  return null;
}

export function PaletteSwitcher() {
  const [active, setActive] = useState<PaletteId>("rosewater");

  useEffect(() => {
    const current = readSavedPalette();
    setActive(current);
    document.documentElement.dataset.theme = current;
  }, []);

  const handleSelect = (id: PaletteId) => {
    setActive(id);
    document.documentElement.dataset.theme = id;
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Chọn bảng màu không gian"
      className="grid grid-cols-2 gap-2.5"
    >
      {PALETTES.map((palette) => {
        const isSelected = active === palette.id;
        return (
          <button
            key={palette.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => handleSelect(palette.id)}
            className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-medium transition-all ${
              isSelected
                ? "border-accent/50 bg-accent-soft text-accent-ink shadow-[0_2px_10px_-6px_rgba(37,22,30,0.28)]"
                : "border-paper-border bg-paper-bg/70 text-ink-secondary hover:border-paper-border-strong hover:text-ink-primary"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 rounded-full border border-white/80 shadow-xs"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${palette.swatchFrom} 0%, ${palette.swatchTo} 100%)`,
                }}
              />
              <span>{palette.label}</span>
            </span>
            {palette.isDefault && (
              <span className="text-[10px] text-ink-muted">Mặc định</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
