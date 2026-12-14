"use client";

import { useState } from "react";
import {
  Check,
  Coffee,
  Copy,
  MapPin,
  Pencil,
  ShieldAlert,
  User,
} from "lucide-react";
import type { HandbookProfile } from "@/lib/domain/handbook";

interface ProfileLedgerProps {
  activeTab: "partner" | "mine";
  onTabChange: (tab: "partner" | "mine") => void;
  partnerLabel: string;
  profile: HandbookProfile | null;
  canEdit: boolean;
  readOnly: boolean;
  onEdit: () => void;
}

export function ProfileLedger({
  activeTab,
  onTabChange,
  partnerLabel,
  profile,
  canEdit,
  readOnly,
  onEdit,
}: ProfileLedgerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyAddress = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  return (
    <section aria-label="Hồ sơ hai người" className="space-y-4">
      <div
        role="tablist"
        aria-label="Chọn hồ sơ xem trong sổ tay"
        className="grid grid-cols-2 gap-1 rounded-full bg-surface-subtle/90 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "partner"}
          onClick={() => onTabChange("partner")}
          className={`min-h-[40px] truncate rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
            activeTab === "partner"
              ? "bg-surface-card text-ink-primary shadow-[0_2px_8px_rgba(17,24,39,0.08)]"
              : "text-ink-secondary hover:text-ink-primary"
          }`}
        >
          Về {partnerLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "mine"}
          onClick={() => onTabChange("mine")}
          className={`min-h-[40px] truncate rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
            activeTab === "mine"
              ? "bg-surface-card text-ink-primary shadow-[0_2px_8px_rgba(17,24,39,0.08)]"
              : "text-ink-secondary hover:text-ink-primary"
          }`}
        >
          Hồ sơ của tôi
        </button>
      </div>

      {!profile ? (
        <div className="rounded-[24px] bg-surface-card p-6 text-center shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
          <p className="font-sans text-base font-semibold text-ink-primary">
            Chưa có hồ sơ của người ấy
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            Khi ghép đôi và người ấy cập nhật hồ sơ, thông tin sẽ tự động đồng bộ ở đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-4 rounded-[26px] bg-surface-card p-5 shadow-[0_8px_28px_rgba(17,24,39,0.06)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={profile.name}
                    className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-surface-subtle"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary">
                    <User className="h-7 w-7" strokeWidth={1.75} />
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="font-sans truncate text-xl font-semibold text-ink-primary">
                    {profile.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {[
                      profile.nickname,
                      profile.birthday ? `Sinh nhật ${profile.birthday}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Chưa điền biệt danh và sinh nhật"}
                  </p>
                </div>
              </div>

              {canEdit && (
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={onEdit}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Chỉnh sửa</span>
                </button>
              )}
            </div>

            {profile.allergies.trim() && (
              <div
                data-testid="allergy-alert"
                className="flex items-start gap-2.5 rounded-[18px] border border-danger/25 bg-danger-soft p-3.5 text-danger"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                <div className="min-w-0 text-xs">
                  <p className="font-semibold">Lưu ý dị ứng</p>
                  <p className="mt-0.5 text-ink-primary">{profile.allergies}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-surface-subtle px-3 py-1.5 font-medium text-ink-primary">
                {profile.height ? `Cao ${profile.height}` : "Chiều cao: chưa ghi"}
              </span>
              <span className="rounded-full bg-surface-subtle px-3 py-1.5 font-medium text-ink-primary">
                {profile.weight ? `Nặng ${profile.weight}` : "Cân nặng: chưa ghi"}
              </span>
              {profile.sizes
                .filter((s) => s.value.trim())
                .map((size) => (
                  <span
                    key={size.label}
                    className="rounded-full bg-surface-subtle px-3 py-1.5 font-medium text-ink-primary"
                  >
                    Cỡ {size.label.toLowerCase()}{" "}
                    <span className="font-mono tabular-nums font-semibold">
                      {size.value}
                    </span>
                  </span>
                ))}
            </div>
          </div>

          <div className="space-y-4 rounded-[24px] bg-surface-card p-5 shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                <Coffee className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
                <span>Đồ uống hay gọi</span>
              </span>
              {profile.drinks.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.drinks.map((drink) => (
                    <span
                      key={drink.name}
                      className="rounded-[16px] bg-surface-subtle/80 px-3 py-1.5 text-xs text-ink-primary"
                    >
                      <span className="font-semibold">{drink.name}</span>
                      {drink.detail ? ` — ${drink.detail}` : ""}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">Chưa thêm đồ uống yêu thích.</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 pt-1 text-xs">
              <div>
                <span className="font-semibold text-ink-secondary">Món thích ăn</span>
                <p className="mt-0.5 leading-relaxed text-ink-primary">
                  {profile.foods || "Chưa ghi chú món ăn hợp khẩu vị"}
                </p>
              </div>
              <div>
                <span className="font-semibold text-ink-secondary">
                  Không thích / Né tránh
                </span>
                <p className="mt-0.5 leading-relaxed text-ink-primary">
                  {profile.dislikes || "Chưa có mục nào"}
                </p>
              </div>
              <div>
                <span className="font-semibold text-ink-secondary">Sở thích</span>
                <p className="mt-0.5 leading-relaxed text-ink-primary">
                  {profile.hobbies || "Chưa ghi chú sở thích"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-[24px] bg-surface-card p-5 shadow-[0_4px_20px_rgba(17,24,39,0.05)]">
            <span className="block text-xs font-semibold text-ink-secondary">
              Địa chỉ hay giao quà / qua đón
            </span>
            {profile.addresses.length === 0 ? (
              <p className="text-xs text-ink-muted">Chưa lưu địa chỉ nào.</p>
            ) : (
              <div className="space-y-2.5">
                {profile.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-start justify-between gap-2.5 rounded-[16px] bg-surface-subtle/60 p-3.5"
                  >
                    <div className="min-w-0 text-xs">
                      <p className="flex items-center gap-1.5 font-semibold text-ink-primary">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
                        <span>{addr.label}</span>
                      </p>
                      <p className="mt-0.5 leading-relaxed text-ink-secondary">
                        {addr.fullAddress}
                      </p>
                      {addr.note && (
                        <p className="mt-0.5 text-ink-muted">{addr.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyAddress(addr.id, addr.fullAddress)}
                      aria-label="Sao chép địa chỉ"
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-border-hairline bg-surface-card px-3 py-1 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle"
                    >
                      {copiedId === addr.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-sage" />
                          <span className="text-sage">Đã sao chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
