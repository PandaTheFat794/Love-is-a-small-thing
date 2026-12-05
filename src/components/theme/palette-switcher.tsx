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
    label: "Hồng phấn",
    swatchFrom: "#D6335C",
    swatchTo: "#F07A65",
    isDefault: true,
  },
  {
    id: "sunset",
    label: "Đào ấm",
    swatchFrom: "#E06D4B",
    swatchTo: "#F28D6B",
  },
  {
    id: "twilight",
    label: "Oải hương",
    swatchFrom: "#7B5AC8",
    swatchTo: "#A57CE8",
  },
  {
    id: "burgundy",
    label: "Rượu vang",
    swatchFrom: "#9B2C4B",
    swatchTo: "#C95674",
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
      className="grid grid-cols-4 gap-2"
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
            className="flex flex-col items-center gap-1.5 rounded-2xl py-1.5 text-center transition-transform active:scale-95"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full p-0.5 transition-all ${
                isSelected ? "ring-2 ring-accent ring-offset-2 ring-offset-paper-surface" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className="h-full w-full rounded-full shadow-xs"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${palette.swatchFrom} 0%, ${palette.swatchTo} 100%)`,
                }}
              />
            </span>
            <span
              className={`text-xs ${
                isSelected
                  ? "font-semibold text-ink-primary"
                  : "font-normal text-ink-muted"
              }`}
            >
              {palette.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
