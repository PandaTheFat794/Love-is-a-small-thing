"use client";

import { useEffect, useMemo, useState } from "react";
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

const BUCKET_ITEMS = [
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

const MILESTONES = [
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

export function DatesPreview() {
  const defaultDate = useMemo(() => getDefaultFutureDate(2), []);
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

  // "+ Lên lịch" form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDate, setDraftDate] = useState(defaultDate);
  const [draftTime, setDraftTime] = useState("19:00");
  const [draftLocation, setDraftLocation] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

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
      summary: "Đang kết nối Open-Meteo",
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
        handbook: SAMPLE_HANDBOOK_CONTEXT,
      }),
    [cityId, timeOfDay, mood, effectiveWeather.verdict]
  );

  const toggleChecklistItem = (planId: string, itemId: string) => {
    setPlans((prev) =>
      prev.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              checklist: plan.checklist.map((item) =>
                item.id === itemId ? { ...item, done: !item.done } : item
              ),
            }
          : plan
      )
    );
  };

  const handleApplySuggestion = (suggestion: DateSuggestion) => {
    const firstPlace = suggestion.itinerary[0]?.place ?? suggestion.cityLabel;
    setPlans((prev) => {
      const [first, ...rest] = prev;
      const updatedFirst: UpcomingDatePlan = {
        ...(first ?? {
          id: `plan-${Date.now()}`,
          statusLabel: "Đã chốt",
          time: suggestion.itinerary[0]?.time ?? "19:00",
        }),
        title: suggestion.title,
        location: `${firstPlace} · ${suggestion.cityLabel}`,
        date: selectedDate,
        itinerary: suggestion.itinerary,
        checklist: suggestion.checklist.map((text, idx) => ({
          id: `applied-${suggestion.id}-${idx}`,
          text,
          done: false,
        })),
      };
      return [updatedFirst, ...rest];
    });
    setAppliedBanner(`Đã áp dụng "${suggestion.title}" vào lịch hẹn.`);
    setActiveTab("plans");
    setTimeout(() => setAppliedBanner(null), 4000);
  };

  const handleCreatePlan = (e: React.FormEvent) => {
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

    const newPlan: UpcomingDatePlan = {
      id: `plan-${Date.now()}`,
      title,
      location: place,
      date: draftDate,
      time: draftTime,
      statusLabel: "Đã lên lịch",
      itinerary: [
        {
          time: draftTime,
          title,
          place,
          note: draftNote.trim() || "Buổi hẹn mới tạo của hai người.",
          isIndoor: true,
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            place
          )}`,
        },
      ],
      checklist: [
        { id: `chk-${Date.now()}`, text: "Nhắn nhắc giờ hẹn trước 1 ngày", done: false },
      ],
    };

    setPlans((prev) => [newPlan, ...prev]);
    setSelectedDate(draftDate);
    setDraftTitle("");
    setDraftLocation("");
    setDraftNote("");
    setShowCreateForm(false);
    setActiveTab("plans");
    setAppliedBanner(`Đã lên lịch "${title}".`);
    setTimeout(() => setAppliedBanner(null), 4000);
  };

  const openScheduleFromBucket = (title: string) => {
    setDraftTitle(title);
    setShowCreateForm(true);
    setActiveTab("plans");
  };

  const weatherStyle = getWeatherStyle(effectiveWeather.verdict);
  const WeatherIcon = weatherStyle.Icon;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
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

      {/* Inline "+ Lên lịch" Creation Form */}
      {showCreateForm && (
        <form
          noValidate
          onSubmit={handleCreatePlan}
          className="paper-card space-y-3 rounded-[24px] p-4"
        >
          <p className="font-serif text-base font-semibold text-ink-primary">
            Tạo lịch hẹn mới
          </p>
          <input
            type="text"
            aria-label="Tên buổi hẹn"
            value={draftTitle}
            onChange={(e) => {
              setDraftTitle(e.target.value);
              if (createFormError) setCreateFormError(null);
            }}
            placeholder="Tên buổi hẹn (vd: Xem phim tối thứ 6)"
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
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
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
          />
          <input
            type="text"
            aria-label="Ghi chú buổi hẹn"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Ghi chú chuẩn bị..."
            className="w-full rounded-xl border border-paper-border-strong bg-paper-bg px-3 py-2 text-xs text-ink-primary"
          />
          {createFormError && (
            <p role="alert" className="text-xs font-medium text-accent">
              {createFormError}
            </p>
          )}
          <div className="flex justify-end gap-2">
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
      )}

      {/* Clean 4-tab underline bar */}
      <div
        role="tablist"
        aria-label="Mục hẹn hò"
        className="grid grid-cols-4 border-b border-paper-border"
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
              className={`-mb-px border-b-2 px-1 py-2.5 text-xs font-semibold transition-colors ${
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

      {appliedBanner && (
        <div className="flex items-center gap-2 rounded-2xl bg-sage-soft px-3.5 py-2.5 text-xs font-medium text-sage">
          <Check className="h-4 w-4 shrink-0" />
          <span>{appliedBanner}</span>
        </div>
      )}

      {activeTab === "plans" && (
        <div className="space-y-5">
          {plans.map((plan, planIdx) => (
            <article
              key={plan.id}
              className="paper-card rounded-[24px] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-serif text-[19px] font-semibold leading-snug text-ink-primary">
                    {plan.title}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-ink-secondary">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>{plan.location}</span>
                  </p>
                  <p className="tabular-nums text-xs text-ink-muted">
                    {plan.date} · {plan.time}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-sage">
                  {plan.statusLabel}
                </span>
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
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-ink-secondary">
                  Lịch trình theo giờ
                </p>
                <ol className="space-y-3 border-l border-paper-border-strong pl-4">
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
              </div>

              {/* Clean Checklist */}
              <div className="space-y-2 border-t border-paper-border pt-3.5">
                <ul className="space-y-2">
                  {plan.checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleChecklistItem(plan.id, item.id)}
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

              <div className="border-t border-paper-border pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                  <CalendarPlus className="h-3.5 w-3.5 text-accent" />
                  {t("dates.exportCalendar")}
                </span>
              </div>
            </article>
          ))}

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
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {t("dates.saveAsMemory")}
            </span>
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
                  <span className="text-ink-muted">
                    ·{" "}
                    {effectiveWeather.source === "open-meteo"
                      ? "Open-Meteo"
                      : effectiveWeather.source === "simulation"
                        ? "Giả lập"
                        : "Dự phòng"}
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
                  onClick={() => handleApplySuggestion(suggestion)}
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
        <div className="divide-y divide-paper-border border-y border-paper-border">
          {BUCKET_ITEMS.map((item) => (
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
      )}

      {activeTab === "milestones" && (
        <div className="divide-y divide-paper-border border-y border-paper-border">
          {MILESTONES.map((ms) => (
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
      )}
    </div>
  );
}
