"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  AlertTriangle,
  Camera,
  Check,
  Coffee,
  Copy,
  Eye,
  HeartHandshake,
  Lock,
  Pencil,
  Plus,
  Ruler,
  Trash2,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  createPartnerNote,
  deletePartnerNote,
  loadCoupleHandbooks,
  loadVisiblePartnerNotes,
  NOTE_CATEGORIES,
  NOTE_CATEGORY_LABELS,
  saveMyHandbook,
  updatePartnerNote,
  type HandbookProfile,
  type NoteCategory,
  type PartnerNote,
} from "@/lib/firebase/handbook";
import { getUserSpace } from "@/lib/firebase/pairing";
import { t } from "@/lib/i18n";
import { fileToCompressedDataUrl } from "@/lib/media/image-resize";

type HandbookTab = "partner" | "mine";

const PREVIEW_MINE_STORAGE_KEY = "smallthing_handbook_mine_v1";
const PREVIEW_NOTES_STORAGE_KEY = "smallthing_handbook_notes_v1";
const PREVIEW_PARTNER_AVATAR_KEY = "smallthing_avatar_partner";

const DEFAULT_PARTNER_PROFILE: HandbookProfile = {
  avatarDataUrl: "/images/demo/avatar-partner.jpg",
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
  customFields: [],
};

const DEFAULT_MINE_PROFILE: HandbookProfile = {
  avatarDataUrl: "/images/demo/avatar-mine.jpg",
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
  customFields: [],
};

const DEFAULT_NOTES: PartnerNote[] = [
  {
    id: "n1",
    authorId: "preview-me",
    category: "gift_idea",
    title: "Máy ảnh film Kodak Ektar H35",
    content: "Đứng nhìn bản màu cát rất lâu — để dành tặng sinh nhật tháng 3.",
    isSecret: true,
    date: "27/11",
    createdAtMs: 2,
  },
  {
    id: "n2",
    authorId: "preview-me",
    category: "small_habit",
    title: "Trời se lạnh rất dễ lạnh tay",
    content: "Nhớ mang sẵn áo khoác mỏng trong cốp xe khi đi chơi tối.",
    isSecret: false,
    date: "19/11",
    createdAtMs: 1,
  },
];

function drinksToText(drinks: HandbookProfile["drinks"]): string {
  return drinks.map((d) => (d.detail ? `${d.name} | ${d.detail}` : d.name)).join("\n");
}

function textToDrinks(raw: string): HandbookProfile["drinks"] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split("|");
      return {
        name: (name ?? "").trim(),
        detail: rest.join("|").trim(),
      };
    })
    .filter((d) => d.name.length > 0);
}

export function HandbookPreview() {
  const [activeTab, setActiveTab] = useState<HandbookTab>("partner");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [authUid, setAuthUid] = useState<string | null>(null);
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [coupleStatus, setCoupleStatus] = useState<string>("preview");

  const [partnerProfile, setPartnerProfile] = useState<HandbookProfile | null>(
    DEFAULT_PARTNER_PROFILE
  );
  const [mineProfile, setMineProfile] = useState<HandbookProfile>(
    DEFAULT_MINE_PROFILE
  );
  const [notes, setNotes] = useState<PartnerNote[]>(DEFAULT_NOTES);

  const [editingMine, setEditingMine] = useState(false);
  const [draftMine, setDraftMine] = useState<HandbookProfile>(
    DEFAULT_MINE_PROFILE
  );
  const [drinksText, setDrinksText] = useState(
    drinksToText(DEFAULT_MINE_PROFILE.drinks)
  );
  const [customLabel, setCustomLabel] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [savingMine, setSavingMine] = useState(false);
  const [mineFormError, setMineFormError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteCategory, setNoteCategory] = useState<NoteCategory>("gift_idea");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSecret, setNoteSecret] = useState(true);
  const [noteFormError, setNoteFormError] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Load preview localStorage defaults first
  useEffect(() => {
    try {
      const savedMineRaw = window.localStorage.getItem(PREVIEW_MINE_STORAGE_KEY);
      if (savedMineRaw) {
        const parsed = JSON.parse(savedMineRaw) as HandbookProfile;
        setMineProfile(parsed);
        setDraftMine(parsed);
        setDrinksText(drinksToText(parsed.drinks));
      }
      const savedPartnerAvatar = window.localStorage.getItem(
        PREVIEW_PARTNER_AVATAR_KEY
      );
      if (savedPartnerAvatar) {
        setPartnerProfile((prev) =>
          prev ? { ...prev, avatarDataUrl: savedPartnerAvatar } : prev
        );
      }
      const savedNotesRaw = window.localStorage.getItem(
        PREVIEW_NOTES_STORAGE_KEY
      );
      if (savedNotesRaw) {
        setNotes(JSON.parse(savedNotesRaw) as PartnerNote[]);
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  // Sync with Firebase Firestore when user is signed in
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        setCoupleStatus("preview");
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setCoupleId(space.coupleId);
      setCoupleStatus(space.coupleStatus);

      try {
        const [hbResult, loadedNotes] = await Promise.all([
          loadCoupleHandbooks(
            space.coupleId,
            user.uid,
            space.displayName,
            space.nickname
          ),
          loadVisiblePartnerNotes(space.coupleId, user.uid),
        ]);
        setMineProfile(hbResult.mine);
        setDraftMine(hbResult.mine);
        setDrinksText(drinksToText(hbResult.mine.drinks));
        setCustomLabel(hbResult.mine.customFields[0]?.label ?? "");
        setCustomValue(hbResult.mine.customFields[0]?.value ?? "");
        setPartnerProfile(hbResult.partner);
        setNotes(loadedNotes);
      } catch {
        // Keep fallback UI on transient network failure
      }
    });

    return () => unsub();
  }, []);

  const currentProfile =
    activeTab === "mine" ? mineProfile : partnerProfile;
  const isLiveCloud = Boolean(authUid && coupleId);

  const openEditMine = () => {
    setDraftMine(mineProfile);
    setDrinksText(drinksToText(mineProfile.drinks));
    setCustomLabel(mineProfile.customFields[0]?.label ?? "");
    setCustomValue(mineProfile.customFields[0]?.value ?? "");
    setProfileNotice(null);
    setEditingMine(true);
  };

  const handleSaveMine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMine.name.trim()) {
      setMineFormError("Vui lòng nhập tên trong hồ sơ.");
      return;
    }
    setMineFormError(null);
    setSavingMine(true);
    setProfileNotice(null);

    const updatedCustom =
      customLabel.trim() && customValue.trim()
        ? [{ label: customLabel.trim(), value: customValue.trim() }]
        : [];

    const nextProfile: HandbookProfile = {
      ...draftMine,
      drinks: textToDrinks(drinksText),
      customFields: updatedCustom,
    };

    try {
      if (isLiveCloud && coupleId && authUid) {
        const saved = await saveMyHandbook(coupleId, authUid, nextProfile);
        setMineProfile(saved);
        setProfileNotice("Đã lưu hồ sơ lên đám mây.");
      } else {
        setMineProfile(nextProfile);
        try {
          window.localStorage.setItem(
            PREVIEW_MINE_STORAGE_KEY,
            JSON.stringify(nextProfile)
          );
        } catch {
          // Ignore quota exceeded
        }
        setProfileNotice("Đã lưu thay đổi.");
      }
      setEditingMine(false);
    } catch (err) {
      setProfileNotice(
        err instanceof Error ? err.message : "Không thể lưu hồ sơ."
      );
    } finally {
      setSavingMine(false);
    }
  };

  const handleAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 320, 0.8);
      if (activeTab === "mine") {
        const nextMine = { ...mineProfile, avatarDataUrl: dataUrl };
        setMineProfile(nextMine);
        setDraftMine(nextMine);
        if (isLiveCloud && coupleId && authUid) {
          await saveMyHandbook(coupleId, authUid, nextMine);
        } else {
          window.localStorage.setItem(
            PREVIEW_MINE_STORAGE_KEY,
            JSON.stringify(nextMine)
          );
        }
      } else if (!isLiveCloud && partnerProfile) {
        setPartnerProfile({ ...partnerProfile, avatarDataUrl: dataUrl });
        window.localStorage.setItem(PREVIEW_PARTNER_AVATAR_KEY, dataUrl);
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

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      setNoteFormError("Vui lòng nhập tiêu đề ghi chú.");
      return;
    }
    if (!noteContent.trim()) {
      setNoteFormError("Vui lòng nhập nội dung ghi chú.");
      return;
    }
    setNoteFormError(null);
    setSavingNote(true);
    try {
      let created: PartnerNote;
      if (isLiveCloud && coupleId && authUid) {
        created = await createPartnerNote(coupleId, authUid, {
          category: noteCategory,
          title: noteTitle.trim(),
          content: noteContent.trim(),
          isSecret: noteSecret,
        });
      } else {
        const now = new Date();
        created = {
          id: `note-${now.getTime()}`,
          authorId: "preview-me",
          category: noteCategory,
          title: noteTitle.trim(),
          content: noteContent.trim(),
          isSecret: noteSecret,
          date: `${String(now.getDate()).padStart(2, "0")}/${String(
            now.getMonth() + 1
          ).padStart(2, "0")}`,
          createdAtMs: now.getTime(),
        };
      }

      const nextNotes = [created, ...notes];
      setNotes(nextNotes);
      if (!isLiveCloud) {
        window.localStorage.setItem(
          PREVIEW_NOTES_STORAGE_KEY,
          JSON.stringify(nextNotes)
        );
      }
      setNoteTitle("");
      setNoteContent("");
      setShowNoteForm(false);
    } finally {
      setSavingNote(false);
    }
  };

  const handleToggleNoteSecret = async (note: PartnerNote) => {
    const nextSecret = !note.isSecret;
    const nextNotes = notes.map((n) =>
      n.id === note.id ? { ...n, isSecret: nextSecret } : n
    );
    setNotes(nextNotes);
    if (isLiveCloud && coupleId) {
      await updatePartnerNote(coupleId, note.id, { isSecret: nextSecret });
    } else {
      window.localStorage.setItem(
        PREVIEW_NOTES_STORAGE_KEY,
        JSON.stringify(nextNotes)
      );
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const nextNotes = notes.filter((n) => n.id !== noteId);
    setNotes(nextNotes);
    if (isLiveCloud && coupleId) {
      await deletePartnerNote(coupleId, noteId);
    } else {
      window.localStorage.setItem(
        PREVIEW_NOTES_STORAGE_KEY,
        JSON.stringify(nextNotes)
      );
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2">
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("handbook.title")}
        </h1>
        {activeTab === "mine" && (
          <button
            type="button"
            onClick={openEditMine}
            className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-surface px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Chỉnh sửa</span>
          </button>
        )}
      </header>

      {/* Segmented Rose Pill Switcher */}
      <div
        role="tablist"
        aria-label="Chọn sổ tay"
        className="bento-tile grid grid-cols-2 gap-1 rounded-full p-1"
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
              onClick={() => {
                setActiveTab(tab.id);
                setEditingMine(false);
              }}
              className={`rounded-full py-2 text-xs font-semibold transition-all ${
                selected
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {profileNotice && (
        <p className="rounded-xl bg-sage/12 px-3 py-2 text-xs font-medium text-sage">
          {profileNotice}
        </p>
      )}

      {/* Partner solo empty state when signed in before partner joins */}
      {activeTab === "partner" && isLiveCloud && coupleStatus === "solo" && !currentProfile && (
        <div className="paper-card rounded-[24px] p-5 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <p className="font-serif text-lg font-semibold text-ink-primary">
            Người ấy chưa tham gia
          </p>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Gửi mã mời trong Cài đặt để người ấy tự điền dị ứng, nước uống tủ
            và size đồ. Bạn vẫn có thể viết sẵn ghi chú nhỏ bên dưới ngay lúc
            này.
          </p>
          <Link
            href="/settings"
            className="inline-flex items-center justify-center rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white"
          >
            Lấy mã mời ghép đôi
          </Link>
        </div>
      )}

      {/* Layer 1: Edit Own Handbook Bottom Sheet */}
      <BottomSheet
        open={activeTab === "mine" && editingMine}
        onClose={() => {
          setEditingMine(false);
          setMineFormError(null);
        }}
        title="Chỉnh sửa hồ sơ"
      >
        <form
          noValidate
          onSubmit={handleSaveMine}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-medium text-ink-secondary">Tên *</span>
              <input
                type="text"
                value={draftMine.name}
                onChange={(e) => {
                  setDraftMine({ ...draftMine, name: e.target.value });
                  if (mineFormError) setMineFormError(null);
                }}
                className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink-secondary">Biệt danh</span>
              <input
                type="text"
                value={draftMine.nickname}
                onChange={(e) =>
                  setDraftMine({ ...draftMine, nickname: e.target.value })
                }
                className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="font-medium text-ink-secondary">Sinh nhật</span>
              <input
                type="text"
                placeholder="14/03"
                value={draftMine.birthday}
                onChange={(e) =>
                  setDraftMine({ ...draftMine, birthday: e.target.value })
                }
                className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink-secondary">Chiều cao</span>
              <input
                type="text"
                placeholder="174 cm"
                value={draftMine.height}
                onChange={(e) =>
                  setDraftMine({ ...draftMine, height: e.target.value })
                }
                className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink-secondary">Cân nặng</span>
              <input
                type="text"
                placeholder="68 kg"
                value={draftMine.weight}
                onChange={(e) =>
                  setDraftMine({ ...draftMine, weight: e.target.value })
                }
                className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {draftMine.sizes.map((sizeItem, idx) => (
              <label key={sizeItem.label} className="space-y-1">
                <span className="font-medium text-ink-secondary">
                  {sizeItem.label}
                </span>
                <input
                  type="text"
                  value={sizeItem.value}
                  onChange={(e) => {
                    const nextSizes = draftMine.sizes.map((s, sIdx) =>
                      sIdx === idx ? { ...s, value: e.target.value } : s
                    );
                    setDraftMine({ ...draftMine, sizes: nextSizes });
                  }}
                  className="w-full rounded-xl border border-paper-border bg-white px-2.5 py-1.5 text-sm text-ink-primary outline-none focus:border-accent"
                />
              </label>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">Lưu ý dị ứng</span>
            <input
              type="text"
              value={draftMine.allergies}
              onChange={(e) =>
                setDraftMine({ ...draftMine, allergies: e.target.value })
              }
              placeholder="Ví dụ: Hải sản có vỏ, đậu phộng"
              className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">
              Nước tủ (mỗi dòng: Tên món | Gu uống)
            </span>
            <textarea
              rows={2}
              value={drinksText}
              onChange={(e) => setDrinksText(e.target.value)}
              className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">Món thích</span>
            <input
              type="text"
              value={draftMine.foods}
              onChange={(e) =>
                setDraftMine({ ...draftMine, foods: e.target.value })
              }
              className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">Không thích</span>
            <input
              type="text"
              value={draftMine.dislikes}
              onChange={(e) =>
                setDraftMine({ ...draftMine, dislikes: e.target.value })
              }
              className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-ink-secondary">Sở thích</span>
            <input
              type="text"
              value={draftMine.hobbies}
              onChange={(e) =>
                setDraftMine({ ...draftMine, hobbies: e.target.value })
              }
              className="w-full rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Mục thêm (vd: Hoa thích)"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              className="rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
            <input
              type="text"
              placeholder="Nội dung"
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              className="rounded-xl border border-paper-border bg-white px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            />
          </div>

          {mineFormError && (
            <p role="alert" className="text-xs font-medium text-accent">
              {mineFormError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingMine(false);
                setMineFormError(null);
              }}
              className="rounded-full px-3.5 py-2 text-xs font-medium text-ink-muted hover:text-ink-primary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingMine}
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {savingMine ? "Đang lưu..." : "Lưu hồ sơ"}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Layer 1 Profile Quick-Scan & Quiet Ledger View */}
      {currentProfile && (
        <>
          {/* Passport Portrait Card */}
          <div className="bento-tile flex items-center justify-between gap-3 rounded-[22px] p-4">
            <div className="flex items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0">
                <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-paper-border bg-paper-soft">
                  <Image
                    src={currentProfile.avatarDataUrl}
                    alt={currentProfile.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                {(activeTab === "mine" || !isLiveCloud) && (
                  <>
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
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-paper-border bg-white text-ink-primary shadow-xs transition-colors hover:text-accent"
                    >
                      <Camera className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink-primary">
                  {currentProfile.name}
                </h2>
                <p className="text-xs text-ink-muted">
                  {currentProfile.nickname || "Chưa đặt biệt danh"}
                </p>
              </div>
            </div>
            <span className="tabular-nums rounded-full bg-paper-soft px-2.5 py-1 text-xs font-semibold text-ink-secondary">
              {currentProfile.birthday || "—"}
            </span>
          </div>

          {/* Left-Accented High-Contrast Allergy Banner */}
          <div className="flex items-start gap-2.5 rounded-2xl border-l-4 border-accent bg-allergy-soft px-4 py-3 text-xs text-allergy">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed text-ink-primary">
              <strong className="font-bold text-accent">Lưu ý dị ứng: </strong>
              {currentProfile.allergies || "Chưa ghi nhận dị ứng"}
            </p>
          </div>

          {/* 2-Column 1-Second Quick-Scan Bento Grid */}
          <div className="grid grid-cols-2 gap-3">
            <article className="space-y-2 rounded-[20px] border border-paper-border bg-paper-surface p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Coffee className="h-3.5 w-3.5 text-accent" />
                <span>Nước tủ</span>
              </div>
              {currentProfile.drinks.length > 0 ? (
                <div className="space-y-2">
                  {currentProfile.drinks.map((d) => (
                    <div key={d.name}>
                      <p className="text-sm font-semibold leading-snug text-ink-primary">
                        {d.name}
                      </p>
                      {d.detail && (
                        <p className="text-xs leading-snug text-ink-muted">
                          {d.detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">Chưa cập nhật</p>
              )}
            </article>

            <article className="space-y-2 rounded-[20px] border border-paper-border bg-paper-surface p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Ruler className="h-3.5 w-3.5 text-accent" />
                <span>Số đo</span>
              </div>
              <div className="tabular-nums space-y-2">
                <div className="text-sm font-semibold leading-snug text-ink-primary">
                  <p>Cao {currentProfile.height || "—"}</p>
                  <p>Nặng {currentProfile.weight || "—"}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {currentProfile.sizes.map((s) => (
                    <span
                      key={s.label}
                      className="rounded-full bg-paper-soft px-2 py-0.5 text-[11px] text-ink-secondary"
                    >
                      {s.label}{" "}
                      <strong className="font-semibold text-ink-primary">
                        {s.value || "—"}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>
            </article>
          </div>

          {/* Quiet Editorial Hairline Rows */}
          <dl className="divide-y divide-paper-border/80 border-y border-paper-border/80">
            <div className="space-y-1 py-3.5">
              <dt className="text-[11px] font-medium text-ink-muted">
                Món thích
              </dt>
              <dd className="text-sm leading-relaxed text-ink-primary">
                {currentProfile.foods || "Chưa cập nhật"}
              </dd>
            </div>

            <div className="space-y-1 py-3.5">
              <dt className="text-[11px] font-medium text-ink-muted">
                Không thích
              </dt>
              <dd className="text-sm leading-relaxed text-ink-secondary">
                {currentProfile.dislikes || "Chưa cập nhật"}
              </dd>
            </div>

            <div className="space-y-1 py-3.5">
              <dt className="text-[11px] font-medium text-ink-muted">
                Sở thích
              </dt>
              <dd className="text-sm leading-relaxed text-ink-primary">
                {currentProfile.hobbies || "Chưa cập nhật"}
              </dd>
            </div>

            {currentProfile.customFields.map((cf) => (
              <div key={cf.label} className="space-y-1 py-3.5">
                <dt className="text-[11px] font-medium text-ink-muted">
                  {cf.label}
                </dt>
                <dd className="text-sm leading-relaxed text-ink-primary">
                  {cf.value}
                </dd>
              </div>
            ))}

            <div className="space-y-2.5 py-3.5">
              <dt className="text-[11px] font-medium text-ink-muted">
                Địa chỉ
              </dt>
              <dd className="space-y-3">
                {currentProfile.addresses.length > 0 ? (
                  currentProfile.addresses.map((addr) => {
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
                        {addr.note && (
                          <p className="text-[11px] text-ink-muted">
                            {addr.note}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-ink-muted">Chưa lưu địa chỉ</p>
                )}
              </dd>
            </div>
          </dl>
        </>
      )}

      {/* Layer 2: Blush Velvet Partner Notes Vault */}
      {activeTab === "partner" && (
        <section className="space-y-3 rounded-[22px] border border-paper-border-strong bg-blush-velvet/55 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-accent" />
              <h3 className="font-display text-base font-bold text-ink-primary">
                Ghi chú nhỏ & Kho bí mật
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowNoteForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm ghi chú</span>
            </button>
          </div>

          <BottomSheet
            open={showNoteForm}
            onClose={() => {
              setShowNoteForm(false);
              setNoteFormError(null);
            }}
            title="Thêm ghi chú nhỏ"
          >
            <form
              noValidate
              onSubmit={handleCreateNote}
              className="space-y-3 text-xs"
            >
              <div className="flex flex-wrap gap-1.5">
                {NOTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoteCategory(cat)}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      noteCategory === cat
                        ? "bg-accent text-white"
                        : "bg-paper-soft text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {NOTE_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <input
                type="text"
                maxLength={100}
                value={noteTitle}
                onChange={(e) => {
                  setNoteTitle(e.target.value);
                  if (noteFormError) setNoteFormError(null);
                }}
                placeholder="Tiêu đề (vd: Cỡ nhẫn ngón áp út)"
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />

              <textarea
                rows={2}
                maxLength={600}
                value={noteContent}
                onChange={(e) => {
                  setNoteContent(e.target.value);
                  if (noteFormError) setNoteFormError(null);
                }}
                placeholder="Ghi chú chi tiết về người ấy..."
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
              />

              {noteFormError && (
                <p role="alert" className="text-xs font-medium text-accent">
                  {noteFormError}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={noteSecret}
                  onClick={() => setNoteSecret((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-paper-border-strong bg-paper-surface px-3 py-1.5 font-medium text-ink-primary"
                >
                  {noteSecret ? (
                    <>
                      <Lock className="h-3.5 w-3.5 text-accent" />
                      <span>Bí mật (chỉ mình tôi)</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-sage" />
                      <span>Chia sẻ cho người ấy</span>
                    </>
                  )}
                </button>

                <button
                  type="submit"
                  disabled={savingNote}
                  className="rounded-full bg-accent px-4 py-1.5 font-semibold text-white disabled:opacity-60"
                >
                  {savingNote ? "Đang lưu..." : "Lưu ghi chú"}
                </button>
              </div>
            </form>
          </BottomSheet>

          <div className="space-y-2.5">
            {notes.length === 0 ? (
              <p className="py-5 text-center text-xs text-ink-muted">
                Chưa có ghi chú nhỏ nào về người ấy.
              </p>
            ) : (
              notes.map((note) => {
                const isAuthor = !isLiveCloud || note.authorId === authUid;
                return (
                  <article key={note.id} className="space-y-1.5 rounded-2xl border border-paper-border bg-paper-surface p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-ink-primary">
                          {note.title}
                        </span>
                        <span className="ml-2 text-[11px] text-ink-muted">
                          {NOTE_CATEGORY_LABELS[note.category]}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-[11px] text-ink-muted">
                        {isAuthor ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleNoteSecret(note)}
                            aria-label={
                              note.isSecret
                                ? "Đổi sang chia sẻ"
                                : "Đổi sang bí mật"
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-paper-soft px-2 py-0.5 font-medium text-ink-secondary hover:text-accent"
                          >
                            {note.isSecret ? (
                              <>
                                <Lock className="h-3 w-3 text-accent" />
                                <span>Bí mật</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3 text-sage" />
                                <span>{note.date}</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <span>{note.date}</span>
                        )}

                        {isAuthor && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(note.id)}
                            aria-label="Xóa ghi chú"
                            className="text-ink-muted hover:text-accent"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {note.content}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </section>
      )}
    </div>
  );
}
