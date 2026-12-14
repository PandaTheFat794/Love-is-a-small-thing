import { z } from "zod";
import { MAX_SINGLE_IMAGE_DATA_URL } from "@/lib/domain/media";

export const THEME_IDS = ["celadon", "oatmilk", "indigo", "midnight"] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME_ID: ThemeId = "celadon";

export const THEME_OPTIONS: readonly {
  id: ThemeId;
  label: string;
  description: string;
  swatchCanvas: string;
  swatchRail: string;
  swatchAccent: string;
}[] = [
  {
    id: "celadon",
    label: "Gốm men ngọc",
    description: "Nền sáng sạch Studio, điểm nhấn hoa hồng nổi bật.",
    swatchCanvas: "#FAFAFA",
    swatchRail: "#111827",
    swatchAccent: "#E11D48",
  },
  {
    id: "oatmilk",
    label: "Trà sữa ấm",
    description: "Giấy kem ấm áp, thanh bên nâu trầm, điểm nhấn đất nung.",
    swatchCanvas: "#F5F1EA",
    swatchRail: "#2C221B",
    swatchAccent: "#B43B1F",
  },
  {
    id: "indigo",
    label: "Gốm chàm",
    description: "Sắc chàm nhẹ nhàng, thanh bên xanh thẫm, điểm nhấn đỏ rượu.",
    swatchCanvas: "#EFF2F7",
    swatchRail: "#182747",
    swatchAccent: "#A9244A",
  },
  {
    id: "midnight",
    label: "Đêm rạp phim",
    description: "Chế độ nền tối dịu mắt khi dùng ban đêm.",
    swatchCanvas: "#0F1115",
    swatchRail: "#181A20",
    swatchAccent: "#F43F5E",
  },
];

export type BackgroundPreset = "petal" | "gradient" | "grain" | "photo";

export interface SpaceBackgroundConfig {
  preset: BackgroundPreset;
  customPhotoDataUrl: string | null;
  tintOpacity: number;
}

export const DEFAULT_SPACE_BACKGROUND: SpaceBackgroundConfig = {
  preset: "petal",
  customPhotoDataUrl: null,
  tintOpacity: 65,
};

export const spaceBackgroundConfigSchema = z.object({
  preset: z.enum(["petal", "gradient", "grain", "photo"]),
  customPhotoDataUrl: z
    .string()
    .max(
      MAX_SINGLE_IMAGE_DATA_URL,
      "Ảnh nền hơi lớn, bạn hãy chọn ảnh nhẹ hơn nhé."
    )
    .nullable(),
  tintOpacity: z.number().int().min(25).max(90),
});

export function isValidThemeId(value: unknown): value is ThemeId {
  return THEME_IDS.includes(value as ThemeId);
}
