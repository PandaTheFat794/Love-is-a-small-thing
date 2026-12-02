"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, Check, Copy, Lock } from "lucide-react";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

type HandbookTab = "partner" | "mine";

const PROFILES = {
  partner: {
    defaultAvatar: "/images/demo/avatar-partner.jpg",
    storageKey: "smallthing_avatar_partner",
    name: "Minh Anh",
    nickname: "Cún",
    birthday: "14/03",
    allergies: "Hải sản có vỏ (tôm, cua), Đậu phộng",
    height: "162 cm",
    weight: "49 kg",
    sizes: [
      { label: "Áo", value: "M" },
      { label: "Quần", value: "28" },
      { label: "Giày", value: "38" },
      { label: "Nhẫn", value: "10" },
    ],
    drinks: [
      { name: "Trà ô long nhài sữa", detail: "30% đường, ít đá, trân châu trắng" },
      { name: "Matcha latte yến mạch", detail: "Không đường, uống nóng trời mưa" },
    ],
    foods: "Mì lạnh Hàn Quốc · Bún đậu không mắm tôm · Bánh flan caramel",
    dislikes: "Hành lá, rau mùi · Đồ ăn quá cay · Chờ ngoài nắng gắt",
    hobbies: "Chụp ảnh film · Tiểu thuyết trinh thám · Tô màu",
    addresses: [
      {
        id: "partner-home",
        label: "Nhà riêng",
        fullAddress: "Số 24 ngõ 18 đường Xuân Diệu, Tây Hồ, Hà Nội",
        note: "Gọi trước 5 phút để xuống cổng",
      },
      {
        id: "partner-work",
        label: "Công ty",
        fullAddress: "Tầng 9, Lotte Center, 54 Liễu Giai, Ba Đình",
        note: "Gửi lễ tân sảnh Tây",
      },
    ],
  },
  mine: {
    defaultAvatar: "/images/demo/avatar-mine.jpg",
    storageKey: "smallthing_avatar_mine",
    name: "Hồ sơ của bạn",
    nickname: "Để người ấy tra nhanh",
    birthday: "09/09",
    allergies: "Sữa bò nguyên kem (nhẹ)",
    height: "174 cm",
    weight: "68 kg",
    sizes: [
      { label: "Áo", value: "L" },
      { label: "Quần", value: "31" },
      { label: "Giày", value: "42" },
      { label: "Nhẫn", value: "16" },
    ],
    drinks: [
      { name: "Cà phê muối", detail: "Ít ngọt, nhiều đá" },
      { name: "Trà đào cam sả", detail: "50% đường, không thêm siro" },
    ],
    foods: "Phở tái lăn · Cơm tấm sườn bì · Bánh mì chảo",
    dislikes: "Sầu riêng · Quán quá ồn vào tối cuối tuần",
    hobbies: "Cầu lông · Pha cà phê pour-over",
    addresses: [
      {
        id: "mine-home",
        label: "Phòng trọ",
        fullAddress: "Số 12 ngách 45 Trần Duy Hưng, Cầu Giấy, Hà Nội",
        note: "Gửi bảo vệ tầng 1",
      },
    ],
  },
} as const;

const SAMPLE_NOTES = [
  {
    id: "n1",
    title: "Máy ảnh film Kodak Ektar H35",
    content: "Đứng nhìn bản màu cát rất lâu — để dành tặng sinh nhật tháng 3.",
    isSecret: true,
    date: "27/11",
  },
  {
    id: "n2",
    title: "Trời se lạnh rất dễ lạnh tay",
    content: "Nhớ mang sẵn áo khoác mỏng trong cốp xe khi đi chơi tối.",
    isSecret: false,
    date: "19/11",
  },
] as const;

export function HandbookPreview() {
  const [activeTab, setActiveTab] = useState<HandbookTab>("partner");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [avatars, setAvatars] = useState<Record<HandbookTab, string>>({
    partner: PROFILES.partner.defaultAvatar,
    mine: PROFILES.mine.defaultAvatar,
  });
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const savedPartner = window.localStorage.getItem(
        PROFILES.partner.storageKey
      );
      const savedMine = window.localStorage.getItem(PROFILES.mine.storageKey);
      setAvatars({
        partner: savedPartner || PROFILES.partner.defaultAvatar,
        mine: savedMine || PROFILES.mine.defaultAvatar,
      });
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const profile = PROFILES[activeTab];

  const handleAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 400, 0.85);
      setAvatars((prev) => ({ ...prev, [activeTab]: dataUrl }));
      try {
        window.localStorage.setItem(profile.storageKey, dataUrl);
      } catch {
        // Ignore quota exceeded
      }
    } catch {
      // Ignore invalid image
    } finally {
      event.target.value = "";
    }
  };

  const handleCopyAddress = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Fallback for non-HTTPS preview
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  return (
    <div className="space-y-5">
      <header className="flex items-baseline justify-between">
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("handbook.title")}
        </h1>
      </header>

      {/* Clean Underline Tab Switcher */}
      <div
        role="tablist"
        aria-label="Chọn sổ tay"
        className="grid grid-cols-2 border-b border-paper-border"
      >
        {(
          [
            { id: "partner", label: t("handbook.partnerTab") },
            { id: "mine", label: t("handbook.mineTab") },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                selected
                  ? "border-accent text-ink-primary"
                  : "border-transparent text-ink-muted hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Identity Row with Personal Portrait Avatar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0">
            <div className="relative h-14 w-14 overflow-hidden rounded-full border border-paper-border-strong bg-paper-soft">
              <Image
                src={avatars[activeTab]}
                alt={profile.name}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              aria-label="Tải ảnh đại diện mới"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Đổi ảnh đại diện"
              className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-paper-border bg-white text-ink-primary shadow-xs transition-colors hover:text-accent"
            >
              <Camera className="h-3 w-3" />
            </button>
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink-primary">
              {profile.name}
            </h2>
            <p className="text-xs text-ink-muted">{profile.nickname}</p>
          </div>
        </div>
        <span className="tabular-nums text-xs font-medium text-ink-secondary">
          {profile.birthday}
        </span>
      </div>

      {/* Single High-Visibility Allergy Alert */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-allergy-soft px-4 py-3 text-xs text-allergy">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="leading-relaxed">
          <strong className="font-semibold">Dị ứng: </strong>
          {profile.allergies}
        </p>
      </div>

      {/* Flat Hairline Ledger */}
      <dl className="divide-y divide-paper-border border-y border-paper-border text-sm">
        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Số đo</dt>
          <dd className="tabular-nums col-span-2 space-y-1 text-ink-primary">
            <div className="flex items-center gap-5 font-medium">
              <span>Cao {profile.height}</span>
              <span>Nặng {profile.weight}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
              {profile.sizes.map((s) => (
                <span key={s.label}>
                  {s.label}{" "}
                  <strong className="font-semibold text-ink-primary">
                    {s.value}
                  </strong>
                </span>
              ))}
            </div>
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Nước tủ</dt>
          <dd className="col-span-2 space-y-2">
            {profile.drinks.map((d) => (
              <div key={d.name}>
                <p className="font-medium text-ink-primary">{d.name}</p>
                <p className="text-xs text-ink-muted">{d.detail}</p>
              </div>
            ))}
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Món thích</dt>
          <dd className="col-span-2 leading-relaxed text-ink-primary">
            {profile.foods}
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Không thích</dt>
          <dd className="col-span-2 leading-relaxed text-ink-secondary">
            {profile.dislikes}
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Sở thích</dt>
          <dd className="col-span-2 leading-relaxed text-ink-primary">
            {profile.hobbies}
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3.5">
          <dt className="text-xs font-medium text-ink-muted">Địa chỉ</dt>
          <dd className="col-span-2 space-y-3">
            {profile.addresses.map((addr) => {
              const isCopied = copiedId === addr.id;
              return (
                <div key={addr.id} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">
                      {addr.label}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyAddress(addr.id, addr.fullAddress)
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-sage" />
                          <span className="text-sage">
                            {t("handbook.copied")}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Chép</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {addr.fullAddress}
                  </p>
                  <p className="text-[11px] text-ink-muted">{addr.note}</p>
                </div>
              );
            })}
          </dd>
        </div>
      </dl>

      {/* Layer 2: Quiet Partner Notes */}
      {activeTab === "partner" && (
        <section className="space-y-2 pt-1">
          <h3 className="font-serif text-lg font-semibold text-ink-primary">
            Ghi chú nhỏ
          </h3>
          <div className="divide-y divide-paper-border border-y border-paper-border">
            {SAMPLE_NOTES.map((note) => (
              <article key={note.id} className="space-y-1 py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink-primary">
                    {note.title}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-ink-muted">
                    {note.isSecret && (
                      <Lock className="h-3 w-3 text-accent" />
                    )}
                    <span>{note.isSecret ? "Bí mật" : note.date}</span>
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {note.content}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
