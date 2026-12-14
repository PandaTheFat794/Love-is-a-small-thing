"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { createEmptyHandbook, type HandbookProfile } from "@/lib/domain/handbook";
import { compressImageFileToDataUrl } from "@/lib/domain/media";

interface ProfileEditorSheetProps {
  open: boolean;
  onClose: () => void;
  initialProfile: HandbookProfile;
  readOnly: boolean;
  onSave: (profile: HandbookProfile) => Promise<void>;
}

export function ProfileEditorSheet({
  open,
  onClose,
  initialProfile,
  readOnly,
  onSave,
}: ProfileEditorSheetProps) {
  const [draft, setDraft] = useState<HandbookProfile>(() =>
    initialProfile ?? createEmptyHandbook("Bạn")
  );
  const [drinkName, setDrinkName] = useState("");
  const [drinkDetail, setDrinkDetail] = useState("");
  const [addrLabel, setAddrLabel] = useState("Nhà riêng");
  const [addrFull, setAddrFull] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(initialProfile);
    setDrinkName(initialProfile.drinks[0]?.name ?? "");
    setDrinkDetail(initialProfile.drinks[0]?.detail ?? "");
    setAddrLabel(initialProfile.addresses[0]?.label ?? "Nhà riêng");
    setAddrFull(initialProfile.addresses[0]?.fullAddress ?? "");
    setError(null);
  }, [initialProfile, open]);

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 480);
      setDraft((prev) => ({ ...prev, avatarDataUrl: compressed }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xử lý ảnh đại diện."
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;
    setSaving(true);
    setError(null);
    try {
      const nextDrinks = drinkName.trim()
        ? [
            { name: drinkName.trim(), detail: drinkDetail.trim() },
            ...draft.drinks.slice(1),
          ]
        : draft.drinks.slice(1);

      const nextAddresses = addrFull.trim()
        ? [
            {
              id: draft.addresses[0]?.id || "addr-primary",
              label: addrLabel.trim() || "Nhà riêng",
              fullAddress: addrFull.trim(),
              note: draft.addresses[0]?.note || "",
            },
            ...draft.addresses.slice(1),
          ]
        : draft.addresses.slice(1);

      await onSave({
        ...draft,
        drinks: nextDrinks,
        addresses: nextAddresses,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không lưu được hồ sơ lúc này."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Chỉnh sửa hồ sơ"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-sm">
        <div className="flex items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleAvatarPick(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-border-strong bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
          >
            <Camera className="h-4 w-4" strokeWidth={1.75} />
            <span>Đổi ảnh đại diện</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Tên hiển thị</span>
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Biệt danh</span>
            <input
              type="text"
              value={draft.nickname}
              onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Sinh nhật</span>
            <input
              type="text"
              placeholder="14/08"
              value={draft.birthday}
              onChange={(e) => setDraft({ ...draft, birthday: e.target.value })}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Chiều cao</span>
            <input
              type="text"
              placeholder="168 cm"
              value={draft.height}
              onChange={(e) => setDraft({ ...draft, height: e.target.value })}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Cân nặng</span>
            <input
              type="text"
              placeholder="55 kg"
              value={draft.weight}
              onChange={(e) => setDraft({ ...draft, weight: e.target.value })}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Dị ứng cần tránh</span>
          <input
            type="text"
            placeholder="Ví dụ: Hải sản có vỏ, đậu phộng"
            value={draft.allergies}
            onChange={(e) => setDraft({ ...draft, allergies: e.target.value })}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Đồ uống yêu thích</span>
            <input
              type="text"
              placeholder="Ô long sữa"
              value={drinkName}
              onChange={(e) => setDrinkName(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Ghi chú đường/đá</span>
            <input
              type="text"
              placeholder="30% đường, ít đá"
              value={drinkDetail}
              onChange={(e) => setDrinkDetail(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Món thích ăn</span>
          <input
            type="text"
            value={draft.foods}
            onChange={(e) => setDraft({ ...draft, foods: e.target.value })}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-ink-primary">
          <span>Sở thích</span>
          <input
            type="text"
            value={draft.hobbies}
            onChange={(e) => setDraft({ ...draft, hobbies: e.target.value })}
            className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
          />
        </label>

        <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-2.5">
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Nhãn địa chỉ</span>
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-ink-primary">
            <span>Địa chỉ</span>
            <input
              type="text"
              placeholder="Số nhà, ngõ, phố..."
              value={addrFull}
              onChange={(e) => setAddrFull(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-border-strong bg-surface-card px-3 py-2 text-sm font-normal text-ink-primary"
            />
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
          {saving ? "Đang lưu..." : "Lưu hồ sơ"}
        </button>
      </form>
    </BottomSheet>
  );
}
