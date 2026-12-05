export type BackgroundPreset = "petal" | "gradient" | "grain" | "photo";

export interface SpaceBackgroundConfig {
  preset: BackgroundPreset;
  customPhotoDataUrl: string | null;
  tintOpacity: number;
}

export const SPACE_BG_STORAGE_KEY = "smallthing_space_background_v2";
export const SPACE_BG_UPDATED_EVENT = "smallthing:bg-updated";

export const DEFAULT_SPACE_BACKGROUND: SpaceBackgroundConfig = {
  preset: "petal",
  customPhotoDataUrl: null,
  tintOpacity: 65,
};

function isValidPreset(value: unknown): value is BackgroundPreset {
  return (
    value === "petal" ||
    value === "gradient" ||
    value === "grain" ||
    value === "photo"
  );
}

export function loadSpaceBackground(): SpaceBackgroundConfig {
  if (typeof window === "undefined") return DEFAULT_SPACE_BACKGROUND;
  try {
    const raw = window.localStorage.getItem(SPACE_BG_STORAGE_KEY);
    if (!raw) return DEFAULT_SPACE_BACKGROUND;
    const parsed = JSON.parse(raw) as Partial<SpaceBackgroundConfig>;
    return {
      preset: isValidPreset(parsed.preset) ? parsed.preset : "petal",
      customPhotoDataUrl:
        typeof parsed.customPhotoDataUrl === "string"
          ? parsed.customPhotoDataUrl
          : null,
      tintOpacity:
        typeof parsed.tintOpacity === "number" &&
        parsed.tintOpacity >= 25 &&
        parsed.tintOpacity <= 90
          ? Math.round(parsed.tintOpacity)
          : 65,
    };
  } catch {
    return DEFAULT_SPACE_BACKGROUND;
  }
}

export function saveSpaceBackground(config: SpaceBackgroundConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SPACE_BG_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(
      new CustomEvent<SpaceBackgroundConfig>(SPACE_BG_UPDATED_EVENT, {
        detail: config,
      })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resetSpaceBackground(): SpaceBackgroundConfig {
  saveSpaceBackground(DEFAULT_SPACE_BACKGROUND);
  return DEFAULT_SPACE_BACKGROUND;
}
