"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { compressImageFileToDataUrl } from "@/lib/domain/media";
import {
  VISITED_PLACE_CATEGORIES,
  type VisitedPlaceCategory,
  type VisitedPlaceInput,
} from "@/lib/domain/memories";

const CATEGORY_LABELS: Record<VisitedPlaceCategory, string> = {
  food: "Quán ăn",
  cafe: "Cà phê",
  outing: "Đi chơi",
};

const DEFAULT_PIN_SVG_DATA_URL =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><rect width='80' height='80' rx='16' fill='%23E4ECE7'/><circle cx='40' cy='34' r='12' fill='%23B82E24'/></svg>";

interface PlaceComposerSheetProps {
  open: boolean;
  onClose: () => void;
  readOnly: boolean;
  onCreate: (input: VisitedPlaceInput) => Promise<void>;
}

export function PlaceComposerSheet({
  open,
  onClose,
  readOnly,
  onCreate,
}: PlaceComposerSheetProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<VisitedPlaceCategory>("cafe");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [rating, setRating] = useState(5);
  const [photo, setPhoto] = useState(DEFAULT_PIN_SVG_DATA_URL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 560);
      setPhoto(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xử lý ảnh địa điểm."
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      const offset = (Math.random() - 0.5) * 0.015;
      await onCreate({
        name: name.trim(),
        category,
        address: address.trim() || name.trim(),
        lat: Number((21.032 + offset).toFixed(4)),
        lng: Number((105.849 + offset).toFixed(4)),
        photo,
        rating,
        note: note.trim(),
        mapsQuery: address.trim() || name.trim(),
      });
      setName("");
      setAddress("");
      setNote("");
      setPhoto(DEFAULT_PIN_SVG_DATA_URL);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không lưu được địa điểm mới."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Lưu địa điểm đã ghé"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <div className="flex flex-wrap gap-2">
          {VISITED_PLACE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold ${
                category === cat
                  ? "border-accent bg-accent text-white"
                  : "border-border-strong bg-surface-card text-ink-primary"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Tên địa điểm</span>
          <input
            type="text"
            required
            placeholder="Tên quán hoặc chỗ chơi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Địa chỉ</span>
          <input
            type="text"
            placeholder="Quận, phố..."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Ghi chú nhỏ</span>
          <input
            type="text"
            placeholder="Ví dụ: Góc ngồi yên tĩnh, dễ quay lại"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="place-photo-input"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Chọn ảnh ghim bản đồ</span>
          </label>
          <input
            id="place-photo-input"
            type="file"
            accept="image/*"
            onChange={(e) => void handlePhotoPick(e)}
            className="sr-only"
          />

          <label className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
            <span>Đánh giá</span>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="min-h-[40px] rounded-[10px] border border-border-strong bg-surface-card px-2.5 py-1 text-xs"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || readOnly}
          className="min-h-[44px] w-full rounded-[10px] bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {saving ? "Đang lưu..." : "Lưu địa điểm"}
        </button>
      </form>
    </BottomSheet>
  );
}
