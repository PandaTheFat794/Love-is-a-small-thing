"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  CalendarPlus,
  Check,
  CheckSquare,
  CloudRain,
  CloudSun,
  ExternalLink,
  MapPin,
  Plus,
  Sparkles,
  Square,
  Sun,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { buildGoogleCalendarUrl } from "@/lib/date-planner/ics";
import { calculateDaysUntilDate } from "@/lib/date-planner/milestones";
import {
  generateDateSuggestions,
  type DateMood,
  type DateSuggestion,
  type DateTimeOfDay,
  type HandbookContext,
  type ItineraryStop,
} from "@/lib/date-planner/suggestions";
import {
  buildSimulatedWeather,
  SUPPORTED_CITIES,
  type DateWeatherForecast,
  type WeatherVerdict,
} from "@/lib/date-planner/weather";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  createBucketItem,
  createDatePlan,
  createMilestone,
  loadBucketList,
  loadDatePlans,
  loadMilestones,
  updateDatePlan,
} from "@/lib/firebase/dates";
import { loadCoupleHandbooks } from "@/lib/firebase/handbook";
import { createMemory } from "@/lib/firebase/memories";
import { getUserSpace } from "@/lib/firebase/pairing";
import { t } from "@/lib/i18n";

type DatesTab = "plans" | "suggest" | "bucket" | "milestones";
type WeatherMode = "live" | "sim-good" | "sim-bad";

interface UpcomingDatePlan {
  id: string;
  title: string;
  location: string;
  date: string;
  time: string;
  statusLabel: string;
  itinerary: ItineraryStop[];
  checklist: { id: string; text: string; done: boolean }[];
}

interface BucketItem {
  id: string;
  title: string;
  category: string;
  note: string;
}

interface MilestoneItem {
  id: string;
  title: string;
  dateLabel: string;
  remaining: string;
}

const SAMPLE_HANDBOOK_CONTEXT: HandbookContext = {
  allergies: ["Hải sản có vỏ (tôm, cua)", "Đậu phộng"],
  dislikes: ["Hành lá, rau mùi", "Đồ ăn quá cay"],
  favoriteFoods: ["Mì lạnh Hàn Quốc", "Bún đậu không mắm tôm", "Bánh flan caramel"],
  favoriteDrinks: ["Trà ô long nhài sữa · 30% đường · ít đá"],
  hobbies: ["Chụp ảnh film", "Đọc tiểu thuyết trinh thám"],
};

const INITIAL_ITINERARY: ItineraryStop[] = [
  {
    time: "17:30",
    title: "Cà phê ven hồ",
    place: "Phố Quảng An, Tây Hồ",
    note: "Gọi đúng gu: Trà ô long nhài sữa · 30% đường · ít đá",
    isIndoor: false,
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Qu%E1%BA%A3ng+An+T%C3%A2y+H%E1%BB%93+H%C3%A0+N%E1%BB%99i",
  },
  {
    time: "18:45",
    title: "Đi bộ ven hồ",
    place: "Đường Thanh Niên – Trúc Bạch",
    note: "Ánh sáng giờ vàng · Hợp sở thích: Chụp ảnh film",
    isIndoor: false,
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=%C4%90%C6%B0%E1%BB%9Dng+Thanh+Ni%C3%AAn+T%C3%A2y+H%E1%BB%93+H%C3%A0+N%E1%BB%99i",
  },
  {
    time: "20:00",
    title: "Ăn tối ấm bụng",
    place: "Tiệm mì phố Trúc Bạch, Ba Đình",
    note: "Tránh hải sản, dặn bếp bỏ hành lá",
    isIndoor: true,
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Ph%E1%BB%91+Tr%C3%BAc+B%E1%BA%A1ch+Ba+%C4%90%C3%ACnh+H%C3%A0+N%E1%BB%99i",
  },
];

const INITIAL_BUCKET_ITEMS: BucketItem[] = [
  {
    id: "b1",
    title: "Cùng tự làm gốm 1 buổi chiều ở Bát Tràng",
    category: "Đi chơi",
    note: "Đặt lịch workshop cuối tuần để đỡ đông",
  },
  {
    id: "b2",
    title: "Tối mưa ở nhà nấu lẩu nấm & xem phim Ghibli",
    category: "Ở nhà",
    note: "Mua sẵn nấm kim châm, đậu phụ non, trà táo đỏ",
  },
  {
    id: "b3",
    title: "Đi chuyến tàu hỏa sáng ra Hải Phòng foodtour",
    category: "Ăn uống",
    note: "Bánh đa cua, bánh mì que, dừa dầm",
  },
];

const INITIAL_MILESTONES: MilestoneItem[] = [
  {
    id: "ms1",
    title: "Kỷ niệm 1 năm bên nhau",
    dateLabel: "18/01",
    remaining: "Còn 47 ngày",
  },
  {
    id: "ms2",
    title: "Sinh nhật Minh Anh",
    dateLabel: "14/03",
    remaining: "Còn 102 ngày",
  },
];

function getDefaultFutureDate(daysAhead = 2): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeatherStyle(verdict: WeatherVerdict) {
  switch (verdict) {
    case "good":
      return { tone: "text-sage", Icon: Sun };
    case "mixed":
      return { tone: "text-ochre", Icon: CloudSun };
    case "bad":
      return { tone: "text-allergy", Icon: CloudRain };
    default:
      return { tone: "text-ink-secondary", Icon: CloudSun };
  }
}

function splitCsvOrDots(value: string): string[] {
  return value
    .split(/[,·]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function DatesPreview() {
  const defaultDate = useMemo(() => getDefaultFutureDate(2), []);
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [handbookCtx, setHandbookCtx] = useState<HandbookContext>(
    SAMPLE_HANDBOOK_CONTEXT
  );

  const [activeTab, setActiveTab] = useState<DatesTab>("plans");
  const [cityId, setCityId] = useState<string>("hanoi");
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [timeOfDay, setTimeOfDay] = useState<DateTimeOfDay>("evening");
  const [mood, setMood] = useState<DateMood>("romantic");
  const [weatherMode, setWeatherMode] = useState<WeatherMode>("live");
  const [liveWeather, setLiveWeather] = useState<DateWeatherForecast | null>(
    null
  );
  const [loadingWeather, setLoadingWeather] = useState<boolean>(false);

  const [plans, setPlans] = useState<UpcomingDatePlan[]>([
    {
      id: "plan-default",
      title: "Ăn mì lạnh & đi dạo quanh Hồ Tây",
      location: "Tiệm mì phố Trúc Bạch · Hà Nội",
      date: defaultDate,
      time: "17:30",
      statusLabel: "Đã chốt",
      itinerary: INITIAL_ITINERARY,
      checklist: [
        { id: "c1", text: "Đặt bàn góc yên tĩnh trước 17h", done: true },
        { id: "c2", text: "Mang áo khoác mỏng cho người ấy", done: true },
        { id: "c3", text: "Đem máy ảnh film chụp ven hồ", done: false },
      ],
    },
  ]);

  const [bucketItems, setBucketItems] =
    useState<BucketItem[]>(INITIAL_BUCKET_ITEMS);
  const [milestones, setMilestones] =
    useState<MilestoneItem[]>(INITIAL_MILESTONES);

  // "+ Lên lịch" form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDate, setDraftDate] = useState(defaultDate);
  const [draftTime, setDraftTime] = useState("19:00");
  const [draftLocation, setDraftLocation] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [createFormError, setCreateFormError] = useState<string | null>(null);

  // Bucket creation form state
  const [showBucketForm, setShowBucketForm] = useState(false);
  const [bucketTitle, setBucketTitle] = useState("");
  const [bucketCategory, setBucketCategory] = useState("Đi chơi");
  const [bucketNote, setBucketNote] = useState("");
  const [bucketError, setBucketError] = useState<string | null>(null);

  // Milestone creation form state
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState("");
  const [msYearly, setMsYearly] = useState(true);
  const [msError, setMsError] = useState<string | null>(null);

  const [savedAsMemory, setSavedAsMemory] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const isLiveCloud = Boolean(authUid && coupleId);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);

      try {
        const [cloudPlans, cloudBucket, cloudMilestones, hbResult] =
          await Promise.all([
            loadDatePlans(space.coupleId),
            loadBucketList(space.coupleId),
            loadMilestones(space.coupleId),
            loadCoupleHandbooks(space.coupleId, user.uid, space.displayName),
          ]);

        setPlans(cloudPlans);
        setBucketItems(
          cloudBucket.map((b) => ({
            id: b.id,
            title: b.title,
            category: b.category,
            note: b.note,
          }))
        );
        setMilestones(
          cloudMilestones.map((ms) => {
            const parts = ms.milestoneDate.split("-");
            const dateLabel =
              parts.length === 3 ? `${parts[2]}/${parts[1]}` : ms.milestoneDate;
            const remaining = calculateDaysUntilDate(
              ms.milestoneDate,
              ms.isRecurringYearly
            ).label;
            return {
              id: ms.id,
              title: ms.title,
              dateLabel,
              remaining,
            };
          })
        );

        const targetHb = hbResult.partner ?? hbResult.mine;
        setHandbookCtx({
          allergies: splitCsvOrDots(targetHb.allergies),
          dislikes: splitCsvOrDots(targetHb.dislikes),
          favoriteFoods: splitCsvOrDots(targetHb.foods),
          favoriteDrinks: targetHb.drinks.map((d) =>
            d.detail ? `${d.name} · ${d.detail}` : d.name
          ),
          hobbies: splitCsvOrDots(targetHb.hobbies),
        });
      } catch {
        // Keep current state on transient failure
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (weatherMode !== "live") return;

    let cancelled = false;
    setLoadingWeather(true);

    fetch(
      `/api/weather?city=${encodeURIComponent(cityId)}&date=${encodeURIComponent(
        selectedDate
      )}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DateWeatherForecast | null) => {
        if (!cancelled && data) {
          setLiveWeather(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveWeather(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingWeather(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cityId, selectedDate, weatherMode]);

  const effectiveWeather: DateWeatherForecast = useMemo(() => {
    if (weatherMode === "sim-good") {
      return buildSimulatedWeather("good", cityId, selectedDate);
    }
    if (weatherMode === "sim-bad") {
      return buildSimulatedWeather("bad", cityId, selectedDate);
    }
    if (liveWeather) {
      return liveWeather;
    }
    return {
      verdict: "unavailable",
      label: loadingWeather ? "Đang tải..." : "Chưa có dự báo",
      summary: "Đang xem dự báo thời tiết",
      advice: "Có thể thử chuyển thời tiết ở mục Gợi ý.",
      tempMinC: null,
      tempMaxC: null,
      rainProbPct: null,
      windKmh: null,
      weatherCode: null,
      city:
        SUPPORTED_CITIES.find((c) => c.id === cityId)?.label ?? "Hà Nội",
      date: selectedDate,
      source: "unavailable",
    };
  }, [cityId, selectedDate, weatherMode, liveWeather, loadingWeather]);

  const suggestions = useMemo(
    () =>
      generateDateSuggestions({
        cityId,
        timeOfDay,
        mood,
        weatherVerdict: effectiveWeather.verdict,
        handbook: handbookCtx,
      }),
    [cityId, timeOfDay, mood, effectiveWeather.verdict, handbookCtx]
  );

  const toggleChecklistItem = async (planId: string, itemId: string) => {
    let updatedChecklist: { id: string; text: string; done: boolean }[] | null =
      null;
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        updatedChecklist = plan.checklist.map((item) =>
          item.id === itemId ? { ...item, done: !item.done } : item
        );
        return { ...plan, checklist: updatedChecklist };
      })
    );

    if (isLiveCloud && coupleId && updatedChecklist) {
      await updateDatePlan(coupleId, planId, { checklist: updatedChecklist });
    }
  };

  const handleApplySuggestion = async (suggestion: DateSuggestion) => {
    const firstPlace = suggestion.itinerary[0]?.place ?? suggestion.cityLabel;
    const newLocation = `${firstPlace} · ${suggestion.cityLabel}`;
    const newChecklist = suggestion.checklist.map((text, idx) => ({
      id: `applied-${suggestion.id}-${idx}`,
      text,
      done: false,
    }));

    if (isLiveCloud && coupleId && authUid) {
      if (plans[0]) {
        const targetId = plans[0].id;
        await updateDatePlan(coupleId, targetId, {
          title: suggestion.title,
          location: newLocation,
          date: selectedDate,
          itinerary: suggestion.itinerary,
          checklist: newChecklist,
        });
        setPlans((prev) => [
          {
            ...prev[0]!,
            title: suggestion.title,
            location: newLocation,
            date: selectedDate,
            itinerary: suggestion.itinerary,
            checklist: newChecklist,
          },
          ...prev.slice(1),
        ]);
      } else {
        const created = await createDatePlan(coupleId, authUid, {
          title: suggestion.title,
          location: newLocation,
          date: selectedDate,
          time: suggestion.itinerary[0]?.time ?? "19:00",
          statusLabel: "Đã chốt",
          itinerary: suggestion.itinerary,
          checklist: newChecklist,
        });
        setPlans([created]);
      }
    } else {
      setPlans((prev) => {
        const [first, ...rest] = prev;
        const updatedFirst: UpcomingDatePlan = {
          ...(first ?? {
            id: `plan-${Date.now()}`,
            statusLabel: "Đã chốt",
            time: suggestion.itinerary[0]?.time ?? "19:00",
          }),
          title: suggestion.title,
          location: newLocation,
          date: selectedDate,
          itinerary: suggestion.itinerary,
          checklist: newChecklist,
        };
        return [updatedFirst, ...rest];
      });
    }

    setAppliedBanner(`Đã áp dụng "${suggestion.title}" vào lịch hẹn.`);
    setActiveTab("plans");
    setTimeout(() => setAppliedBanner(null), 4000);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    if (!title) {
      setCreateFormError("Vui lòng nhập tên buổi hẹn.");
      return;
    }
    setCreateFormError(null);

    const cityLabel =
      SUPPORTED_CITIES.find((c) => c.id === cityId)?.label ?? "Hà Nội";
    const place = draftLocation.trim() || cityLabel;
    const itinerary = [
      {
        time: draftTime,
        title,
        place,
        note: draftNote.trim() || "Buổi hẹn do hai đứa tự lên lịch.",
        isIndoor: false,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          place
        )}`,
      },
    ];
    const checklist = [
      {
        id: `chk-${Date.now()}`,
        text: draftNote.trim() || "Nhắn nhau trước giờ hẹn 30 phút",
        done: false,
      },
    ];

    let created: UpcomingDatePlan;
    if (isLiveCloud && coupleId && authUid) {
      created = await createDatePlan(coupleId, authUid, {
        title,
        location: place,
        date: draftDate,
        time: draftTime,
        statusLabel: "Đã lên lịch",
        itinerary,
        checklist,
      });
    } else {
      created = {
        id: `plan-${Date.now()}`,
        title,
        location: place,
        date: draftDate,
        time: draftTime,
        statusLabel: "Đã lên lịch",
        itinerary,
        checklist,
      };
    }

    setPlans((prev) => [created, ...prev]);
    setDraftTitle("");
    setDraftLocation("");
    setDraftNote("");
    setShowCreateForm(false);
    setActiveTab("plans");
    setAppliedBanner(`Đã thêm lịch hẹn "${title}".`);
    setTimeout(() => setAppliedBanner(null), 4000);
  };

  const handleSaveCompletedAsMemory = async () => {
    if (isLiveCloud && coupleId && authUid) {
      await createMemory(
        coupleId,
        authUid,
        authName,
        "/images/demo/avatar-mine.jpg",
        {
          title: "Triển lãm tranh màu nước",
          content: "Lưu từ buổi hẹn đã hoàn thành tại Phố Hàng Bài.",
          location: "Phố Hàng Bài",
          image: "/images/demo/rainy-evening.jpg",
          isPrivate: false,
        }
      );
    }
    setSavedAsMemory(true);
    setAppliedBanner("Đã lưu buổi hẹn thành một kỷ niệm mới!");
    setTimeout(() => setAppliedBanner(null), 4000);
  };

  const handleCreateBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) {
      setBucketError("Vui lòng nhập điều hai bạn muốn làm.");
      return;
    }
    setBucketError(null);

    let created: BucketItem;
    if (isLiveCloud && coupleId && authUid) {
      const saved = await createBucketItem(coupleId, authUid, {
        title: bucketTitle.trim(),
        category: bucketCategory,
        note: bucketNote.trim() || "Ý tưởng hẹn hò mới.",
      });
      created = {
        id: saved.id,
        title: saved.title,
        category: saved.category,
        note: saved.note,
      };
    } else {
      created = {
        id: `b-${Date.now()}`,
        title: bucketTitle.trim(),
        category: bucketCategory,
        note: bucketNote.trim() || "Ý tưởng hẹn hò mới.",
      };
    }

    setBucketItems((prev) => [created, ...prev]);
    setBucketTitle("");
    setBucketNote("");
    setShowBucketForm(false);
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) {
      setMsError("Vui lòng nhập tên mốc nhớ.");
      return;
    }
    if (!msDate.trim()) {
      setMsError("Vui lòng chọn ngày mốc nhớ.");
      return;
    }
    setMsError(null);

    const parts = msDate.split("-");
    const dateLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}` : msDate;
    const remaining = calculateDaysUntilDate(msDate, msYearly).label;

    let createdId = `ms-${Date.now()}`;
    if (isLiveCloud && coupleId && authUid) {
      const saved = await createMilestone(coupleId, authUid, {
        title: msTitle.trim(),
        milestoneDate: msDate,
        isRecurringYearly: msYearly,
      });
      createdId = saved.id;
    }

    setMilestones((prev) => [
      {
        id: createdId,
        title: msTitle.trim(),
        dateLabel,
        remaining,
      },
      ...prev,
    ]);
    setMsTitle("");
    setMsDate("");
    setShowMilestoneForm(false);
  };

  const openScheduleFromBucket = (title: string) => {
    setDraftTitle(title);
    setCreateFormError(null);
    setShowCreateForm(true);
    setActiveTab("plans");
  };

  const weatherStyle = getWeatherStyle(effectiveWeather.verdict);
  const WeatherIcon = weatherStyle.Icon;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2">
        <h1 className="font-serif text-[26px] font-semibold tracking-[-0.02em] text-ink-primary">
          {t("dates.title")}
        </h1>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t("dates.createDate")}</span>
        </button>
      </header>

      {/* Bottom Sheet "+ Lên lịch" Creation Form */}
      <BottomSheet
        open={showCreateForm}
        onClose={() => {
          setShowCreateForm(false);
          setCreateFormError(null);
        }}
        title="Tạo lịch hẹn mới"
      >
        <form
          noValidate
          onSubmit={handleCreatePlan}
          className="space-y-3 text-xs"
        >
          <input
            type="text"
            aria-label="Tên buổi hẹn"
            value={draftTitle}
            onChange={(e) => {
              setDraftTitle(e.target.value);
              if (createFormError) setCreateFormError(null);
            }}
            placeholder="Tên buổi hẹn (vd: Xem phim tối thứ 6)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              aria-label="Ngày hẹn mới"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-paper-border-strong bg-paper-bg px-2.5 py-2 text-xs text-ink-primary"
            />
            <input
              type="time"
              aria-label="Giờ hẹn mới"
              value={draftTime}
              onChange={(e) => setDraftTime(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-paper-border-strong bg-paper-bg px-2.5 py-2 text-xs text-ink-primary"
            />
          </div>
          <input
            type="text"
            aria-label="Địa điểm buổi hẹn"
            value={draftLocation}
            onChange={(e) => setDraftLocation(e.target.value)}
            placeholder="Địa điểm (vd: Rạp CGV Vincom Bà Triệu)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
          />
          <input
            type="text"
            aria-label="Ghi chú buổi hẹn"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Ghi chú chuẩn bị..."
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
          />
          {createFormError && (
            <p role="alert" className="text-xs font-medium text-accent">
              {createFormError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setCreateFormError(null);
              }}
              className="rounded-full px-3.5 py-2 text-xs font-medium text-ink-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              Lưu lịch hẹn
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Frosted Rose Segmented 4-Tab Bar */}
      <div
        role="tablist"
        aria-label="Mục hẹn hò"
        className="bento-tile grid grid-cols-4 gap-1 rounded-full p-1"
      >
        {(
          [
            { id: "plans", label: t("dates.plansTab") },
            { id: "suggest", label: t("dates.suggestTab") },
            { id: "bucket", label: t("dates.bucketTab") },
            { id: "milestones", label: t("dates.milestonesTab") },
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
              className={`rounded-full px-1 py-2 text-xs font-semibold transition-all ${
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

      {appliedBanner && (
        <div className="flex items-center gap-2 rounded-2xl bg-sage-soft px-3.5 py-2.5 text-xs font-medium text-sage">
          <Check className="h-4 w-4 shrink-0" />
          <span>{appliedBanner}</span>
        </div>
      )}

      {activeTab === "plans" && (
        <div className="space-y-5">
          {plans.length === 0 ? (
            <div className="paper-card rounded-[24px] p-5 text-center space-y-2">
              <p className="font-serif text-lg font-semibold text-ink-primary">
                Chưa có lịch hẹn nào
              </p>
              <p className="text-xs text-ink-secondary">
                Bấm &ldquo;Lên lịch&rdquo; ở góc trên hoặc sang tab Gợi ý để
                tạo buổi hẹn đầu tiên nhé.
              </p>
            </div>
          ) : (
            plans.map((plan, planIdx) => {
              const icsHref = `/api/dates/ics?id=${encodeURIComponent(
                plan.id
              )}&title=${encodeURIComponent(
                plan.title
              )}&date=${encodeURIComponent(plan.date)}&time=${encodeURIComponent(
                plan.time
              )}&location=${encodeURIComponent(plan.location)}`;
              const gcalHref = buildGoogleCalendarUrl({
                id: plan.id,
                title: plan.title,
                date: plan.date,
                time: plan.time,
                location: plan.location,
              });

              return (
                <article
                  key={plan.id}
                  className="bento-tile overflow-hidden rounded-[24px]"
                >
                  {/* Boarding-Pass Rose Gradient Top Strip */}
                  <div className="hero-rose-gradient flex items-center justify-between gap-2 px-4 py-3 text-white">
                    <span className="tabular-nums text-[11px] font-semibold uppercase tracking-[0.05em]">
                      {plan.date} · {plan.time}
                    </span>
                    <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-sage">
                      {plan.statusLabel}
                    </span>
                  </div>

                  <div className="space-y-3.5 p-4">
                    <div className="space-y-1">
                      <h2 className="font-display text-[19px] font-semibold leading-snug text-ink-primary">
                        {plan.title}
                      </h2>
                      <p className="flex items-center gap-1.5 text-xs text-ink-secondary">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                        <span>{plan.location}</span>
                      </p>
                    </div>

                  {planIdx === 0 && (
                    <div className="flex items-center justify-between gap-2 border-y border-paper-border py-3 text-xs">
                      <div className="flex items-center gap-2">
                        <WeatherIcon
                          className={`h-4 w-4 shrink-0 ${weatherStyle.tone}`}
                        />
                        <span className={`font-semibold ${weatherStyle.tone}`}>
                          {effectiveWeather.label}
                        </span>
                        {effectiveWeather.tempMinC !== null &&
                          effectiveWeather.tempMaxC !== null && (
                            <span className="tabular-nums text-ink-secondary">
                              {effectiveWeather.tempMinC}–
                              {effectiveWeather.tempMaxC}°C · Mưa{" "}
                              {effectiveWeather.rainProbPct ?? 0}%
                            </span>
                          )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("suggest")}
                        className="shrink-0 font-semibold text-accent hover:underline"
                      >
                        Gợi ý →
                      </button>
                    </div>
                  )}

                  {/* Minimal Vertical Itinerary */}
                  <ol className="space-y-2.5 border-l border-paper-border-strong pl-4">
                      {plan.itinerary.map((stop, idx) => (
                        <li key={`${stop.time}-${idx}`} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent"
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-ink-primary">
                                <span className="tabular-nums mr-1.5 text-accent">
                                  {stop.time}
                                </span>
                                {stop.title}
                              </p>
                              <p className="text-[11px] text-ink-secondary">
                                {stop.place}
                              </p>
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {stop.note}
                              </p>
                            </div>
                            <a
                              href={stop.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-ink-secondary hover:text-accent"
                            >
                              <span>Maps</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </li>
                      ))}
                    </ol>

                  {/* Clean Checklist */}
                  <div className="space-y-2 border-t border-paper-border pt-3.5">
                    <ul className="space-y-2">
                      {plan.checklist.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() =>
                              void toggleChecklistItem(plan.id, item.id)
                            }
                            className="flex w-full items-center gap-2.5 text-left text-xs"
                          >
                            {item.done ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-sage" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-ink-muted" />
                            )}
                            <span
                              className={
                                item.done
                                  ? "text-ink-muted line-through"
                                  : "text-ink-primary"
                              }
                            >
                              {item.text}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Perforated Ticket Divider */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-paper-border-strong pt-3">
                    <a
                      href={icsHref}
                      download={`hen-ho-${plan.date}.ics`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft px-3 py-1.5 text-xs font-semibold text-ink-primary hover:text-accent"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-accent" />
                      <span>{t("dates.exportCalendar")}</span>
                    </a>
                    <a
                      href={gcalHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-accent-hover"
                    >
                      <span>Google Calendar</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  </div>
                </article>
              );
            })
          )}

          {/* Completed Date Row */}
          <div className="flex items-center justify-between gap-3 border-t border-paper-border pt-4">
            <div>
              <p className="font-serif text-[16px] font-semibold text-ink-primary">
                Triển lãm tranh màu nước
              </p>
              <p className="tabular-nums text-xs text-ink-muted">
                22/11 · Phố Hàng Bài
              </p>
            </div>
            <button
              type="button"
              disabled={savedAsMemory}
              onClick={() => void handleSaveCompletedAsMemory()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:bg-sage"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {savedAsMemory ? "Đã lưu kỷ niệm" : t("dates.saveAsMemory")}
              </span>
            </button>
          </div>
        </div>
      )}

      {activeTab === "suggest" && (
        <div className="space-y-5">
          {/* Compact Controls */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <select
                aria-label="Thành phố"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full rounded-xl border border-paper-border-strong bg-white px-3 py-2 text-xs font-medium text-ink-primary"
              >
                {SUPPORTED_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.label}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Ngày hẹn"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-paper-border-strong bg-white px-2.5 py-2 text-xs font-medium text-ink-primary"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "morning", label: "Sáng" },
                  { id: "afternoon", label: "Chiều" },
                  { id: "evening", label: "Tối" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTimeOfDay(item.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    timeOfDay === item.id
                      ? "bg-ink-primary text-white"
                      : "bg-paper-soft text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
              {(
                [
                  { id: "romantic", label: "Lãng mạn" },
                  { id: "chill", label: "Thư giãn" },
                  { id: "foodie", label: "Ăn uống" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMood(item.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    mood === item.id
                      ? "bg-accent text-white"
                      : "bg-paper-soft text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Crisp Weather Verdict Strip */}
          <section className="paper-card rounded-[22px] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs">
                  <WeatherIcon className={`h-4 w-4 ${weatherStyle.tone}`} />
                  <span className={`font-semibold ${weatherStyle.tone}`}>
                    {effectiveWeather.label}
                  </span>
                </div>
                <p className="text-xs font-medium text-ink-primary">
                  {effectiveWeather.city} · {effectiveWeather.summary}
                </p>
              </div>
              {effectiveWeather.tempMaxC !== null && (
                <div className="tabular-nums text-right text-xs">
                  <p className="font-semibold text-ink-primary">
                    {effectiveWeather.tempMinC}–{effectiveWeather.tempMaxC}°C
                  </p>
                  <p className="text-ink-muted">
                    Mưa {effectiveWeather.rainProbPct ?? 0}%
                  </p>
                </div>
              )}
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary">
              {effectiveWeather.advice}
            </p>

            <div className="flex items-center gap-1.5 border-t border-paper-border pt-2.5">
              {(
                [
                  { id: "live", label: "Thực tế" },
                  { id: "sim-good", label: "Trời đẹp" },
                  { id: "sim-bad", label: "Trời mưa xấu" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={weatherMode === opt.id}
                  onClick={() => setWeatherMode(opt.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    weatherMode === opt.id
                      ? "bg-ink-primary text-white"
                      : "bg-paper-soft text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Clean Suggestion Cards */}
          <div className="space-y-4">
            {suggestions.map((suggestion) => (
              <article
                key={suggestion.id}
                className="paper-card rounded-[22px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-serif text-[17px] font-semibold leading-snug text-ink-primary">
                    {suggestion.title}
                  </h2>
                  <span className="shrink-0 text-[11px] font-medium text-ink-muted">
                    {suggestion.setting === "indoor"
                      ? "Trong nhà"
                      : suggestion.setting === "outdoor"
                        ? "Ngoài trời"
                        : "Linh hoạt"}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-ink-secondary">
                  {suggestion.avoidedAllergies.length > 0 && (
                    <span className="font-medium text-allergy">
                      Đã tránh: {suggestion.avoidedAllergies[0]}
                    </span>
                  )}
                  {suggestion.matchedPreferences[0] && (
                    <span> · Hợp gu: {suggestion.matchedPreferences[0]}</span>
                  )}
                  {effectiveWeather.verdict === "bad" && (
                    <span className="font-medium text-ochre">
                      {" "}
                      · Không lo ướt mưa
                    </span>
                  )}
                </p>

                <ol className="space-y-2 border-l border-paper-border-strong pl-3.5">
                  {suggestion.itinerary.map((stop, idx) => (
                    <li
                      key={`${suggestion.id}-${idx}`}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-ink-primary">
                          <span className="tabular-nums mr-1.5 font-semibold text-accent">
                            {stop.time}
                          </span>
                          {stop.title}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {stop.place}
                        </p>
                      </div>
                      <a
                        href={stop.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-ink-secondary hover:text-accent"
                      >
                        <span>Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ol>

                <button
                  type="button"
                  onClick={() => void handleApplySuggestion(suggestion)}
                  className="inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                >
                  Áp dụng vào Lịch hẹn
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "bucket" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowBucketForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-paper-border-strong bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-primary hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm ý tưởng</span>
            </button>
          </div>

          <BottomSheet
            open={showBucketForm}
            onClose={() => {
              setShowBucketForm(false);
              setBucketError(null);
            }}
            title="Thêm ý tưởng mới"
          >
            <form
              noValidate
              onSubmit={handleCreateBucket}
              className="space-y-3 text-xs"
            >
              <input
                type="text"
                value={bucketTitle}
                onChange={(e) => {
                  setBucketTitle(e.target.value);
                  if (bucketError) setBucketError(null);
                }}
                placeholder="Điều hai đứa muốn làm cùng nhau..."
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  aria-label="Nhóm ý tưởng"
                  value={bucketCategory}
                  onChange={(e) => setBucketCategory(e.target.value)}
                  className="rounded-xl border border-paper-border-strong bg-paper-bg px-2 py-2 text-xs text-ink-primary"
                >
                  <option value="Đi chơi">Đi chơi</option>
                  <option value="Ăn uống">Ăn uống</option>
                  <option value="Ở nhà">Ở nhà</option>
                  <option value="Du lịch">Du lịch</option>
                </select>
                <input
                  type="text"
                  value={bucketNote}
                  onChange={(e) => setBucketNote(e.target.value)}
                  placeholder="Ghi chú nhỏ..."
                  className="col-span-2 rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
                />
              </div>
              {bucketError && (
                <p role="alert" className="font-medium text-accent">
                  {bucketError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowBucketForm(false);
                    setBucketError(null);
                  }}
                  className="rounded-full px-3 py-1.5 text-ink-muted"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-accent px-4 py-1.5 font-semibold text-white"
                >
                  Lưu ý tưởng
                </button>
              </div>
            </form>
          </BottomSheet>

          <div className="divide-y divide-paper-border border-y border-paper-border">
            {bucketItems.map((item) => (
              <article key={item.id} className="space-y-1.5 py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-serif text-[16px] font-semibold text-ink-primary">
                    {item.title}
                  </h2>
                  <span className="shrink-0 text-[11px] text-ink-muted">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-ink-secondary">{item.note}</p>
                  <button
                    type="button"
                    onClick={() => openScheduleFromBucket(item.title)}
                    className="shrink-0 text-xs font-semibold text-accent hover:underline"
                  >
                    Lên lịch →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "milestones" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowMilestoneForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-paper-border-strong bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-primary hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm mốc nhớ</span>
            </button>
          </div>

          <BottomSheet
            open={showMilestoneForm}
            onClose={() => {
              setShowMilestoneForm(false);
              setMsError(null);
            }}
            title="Thêm mốc nhớ"
          >
            <form
              noValidate
              onSubmit={handleCreateMilestone}
              className="space-y-3 text-xs"
            >
              <input
                type="text"
                value={msTitle}
                onChange={(e) => {
                  setMsTitle(e.target.value);
                  if (msError) setMsError(null);
                }}
                placeholder="Tên mốc nhớ (vd: Kỷ niệm 2 năm)"
                className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
              />
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  aria-label="Ngày mốc nhớ"
                  value={msDate}
                  onChange={(e) => {
                    setMsDate(e.target.value);
                    if (msError) setMsError(null);
                  }}
                  className="tabular-nums min-w-0 flex-1 rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary outline-none focus:border-accent"
                />
                <label className="inline-flex shrink-0 items-center gap-1.5 text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={msYearly}
                    onChange={(e) => setMsYearly(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Lặp mỗi năm</span>
                </label>
              </div>
              {msError && (
                <p role="alert" className="font-medium text-accent">
                  {msError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowMilestoneForm(false);
                    setMsError(null);
                  }}
                  className="rounded-full px-3 py-1.5 text-ink-muted"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-accent px-4 py-1.5 font-semibold text-white"
                >
                  Lưu mốc nhớ
                </button>
              </div>
            </form>
          </BottomSheet>

          <div className="divide-y divide-paper-border border-y border-paper-border">
            {milestones.map((ms) => (
              <article
                key={ms.id}
                className="flex items-center justify-between gap-3 py-4"
              >
                <div>
                  <h2 className="font-serif text-[16px] font-semibold text-ink-primary">
                    {ms.title}
                  </h2>
                  <p className="tabular-nums text-xs text-ink-muted">
                    {ms.dateLabel}
                  </p>
                </div>
                <span className="tabular-nums text-xs font-semibold text-accent">
                  {ms.remaining}
                </span>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
