"use client";

import { useSpace } from "@/components/providers/space-provider";
import { THEME_OPTIONS, type ThemeId } from "@/lib/domain/theme";

export type PaletteId = ThemeId;
export const PALETTES = THEME_OPTIONS;

export function ThemeSync() {
  return null;
}

export function PaletteSwitcher() {
  const { themeId, setThemeId } = useSpace();

  return (
    <div
      role="radiogroup"
      aria-label="Chọn bảng màu không gian"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
    >
      {THEME_OPTIONS.map((palette) => {
        const isSelected = themeId === palette.id;
        return (
          <button
            key={palette.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => setThemeId(palette.id)}
            className={`flex min-h-[68px] flex-col items-center justify-center gap-2 rounded-[18px] border px-2.5 py-2.5 text-center transition-colors ${
              isSelected
                ? "border-accent/50 bg-accent-soft/70 text-accent-ink ring-1 ring-accent/30"
                : "border-border-hairline bg-surface-card text-ink-secondary hover:border-border-strong"
            }`}
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span
                className="h-4 w-4 rounded-full border border-border-strong"
                style={{ backgroundColor: palette.swatchCanvas }}
              />
              <span
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: palette.swatchRail }}
              />
              <span
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: palette.swatchAccent }}
              />
            </span>
            <span className="text-xs font-semibold leading-tight">
              {palette.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
