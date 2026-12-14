import { z } from "zod";
import { MAX_SINGLE_IMAGE_DATA_URL } from "@/lib/domain/media";
import {
  CITY_DATE_TEMPLATES,
  buildGenericCityTemplates,
  type DateMood,
  type DateTimeOfDay,
  type RawSuggestionTemplate,
} from "@/lib/domain/date-presets";

export type WeatherVerdict = "good" | "mixed" | "bad" | "unavailable";
export type { DateMood, DateTimeOfDay };

export interface CityPreset {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export const SUPPORTED_CITIES: readonly CityPreset[] = [
  { id: "hanoi", label: "Hà Nội", latitude: 21.0285, longitude: 105.8542, timezone: "Asia/Bangkok" },
  { id: "hcmc", label: "TP.HCM", latitude: 10.8231, longitude: 106.6297, timezone: "Asia/Bangkok" },
  { id: "danang", label: "Đà Nẵng", latitude: 16.0544, longitude: 108.2022, timezone: "Asia/Bangkok" },
  { id: "dalat", label: "Đà Lạt", latitude: 11.9404, longitude: 108.4583, timezone: "Asia/Bangkok" },
  { id: "haiphong", label: "Hải Phòng", latitude: 20.8449, longitude: 106.6881, timezone: "Asia/Bangkok" },
];

export interface DateWeatherForecast {
  verdict: WeatherVerdict;
  label: string;
  summary: string;
  advice: string;
  tempMinC: number | null;
  tempMaxC: number | null;
  rainProbPct: number | null;
  windKmh: number | null;
  weatherCode: number | null;
  city: string;
  date: string;
  source: "live" | "unavailable" | "simulation";
}

export interface ItineraryStop {
  time: string;
  title: string;
  place: string;
  note: string;
  isIndoor: boolean;
  mapsUrl: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface FirestoreDatePlan {
  id: string;
  createdBy: string;
  title: string;
  location: string;
  date: string;
  time: string;
  statusLabel: string;
  itinerary: ItineraryStop[];
  checklist: ChecklistItem[];
  createdAtMs: number;
}

export interface FirestoreBucketItem {
  id: string;
  createdBy: string;
  title: string;
  category: string;
  note: string;
  isDone: boolean;
  createdAtMs: number;
}

export interface FirestoreMilestone {
  id: string;
  createdBy: string;
  title: string;
  milestoneDate: string;
  isRecurringYearly: boolean;
  createdAtMs: number;
}

export interface CoupleHeroSettings {
  coupleName: string;
  anniversaryDate: string | null;
  coverDataUrl: string | null;
}

export interface HandbookContext {
  allergies: readonly string[];
  dislikes: readonly string[];
  favoriteFoods: readonly string[];
  favoriteDrinks: readonly string[];
  hobbies: readonly string[];
}

export interface DateSuggestion {
  id: string;
  title: string;
  setting: "indoor" | "outdoor" | "hybrid";
  cityLabel: string;
  mood: DateMood;
  weatherFitNote: string;
  avoidedAllergies: string[];
  matchedPreferences: string[];
  checklist: string[];
  itinerary: ItineraryStop[];
}

export const datePlanInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên buổi hẹn.").max(140),
  location: z.string().trim().max(200),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().trim().regex(/^\d{2}:\d{2}$/),
  statusLabel: z.string().trim().max(40),
  itinerary: z
    .array(
      z.object({
        time: z.string().trim().max(20),
        title: z.string().trim().max(140),
        place: z.string().trim().max(200),
        note: z.string().trim().max(300),
        isIndoor: z.boolean(),
        mapsUrl: z.string().trim().max(500),
      })
    )
    .max(10),
  checklist: z
    .array(
      z.object({
        id: z.string().trim().max(80),
        text: z.string().trim().max(200),
        done: z.boolean(),
      })
    )
    .max(20),
});

export const bucketItemInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập điều muốn làm.").max(160),
  category: z.string().trim().min(1).max(40),
  note: z.string().trim().max(300),
});

export const milestoneInputSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên mốc nhớ.").max(120),
  milestoneDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày mốc nhớ phải theo định dạng YYYY-MM-DD."),
  isRecurringYearly: z.boolean(),
});

export const heroSettingsPatchSchema = z.object({
  anniversaryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  coverDataUrl: z
    .string()
    .max(MAX_SINGLE_IMAGE_DATA_URL, "Ảnh bìa quá lớn, vui lòng chọn ảnh nhỏ hơn.")
    .nullable()
    .optional(),
});

const MS_PER_DAY = 86_400_000;

function toLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateParts(isoDate: string): {
  year: number | null;
  month: number;
  day: number;
} | null {
  const trimmed = isoDate.trim();
  const full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (full) {
    const year = Number(full[1]);
    const month = Number(full[2]);
    const day = Number(full[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  const short = /^(\d{2})\/(\d{2})$/.exec(trimmed);
  if (short) {
    const day = Number(short[1]);
    const month = Number(short[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year: null, month, day };
    }
  }
  return null;
}

export function calculateDaysUntilDate(
  isoDateOrMonthDay: string,
  isRecurringYearly: boolean,
  now: Date = new Date()
): { daysRemaining: number; label: string } {
  const parts = parseDateParts(isoDateOrMonthDay);
  if (!parts) return { daysRemaining: 0, label: "Chưa đặt ngày" };

  const today = toLocalMidnight(now);
  let target: Date;
  if (isRecurringYearly || parts.year === null) {
    target = new Date(today.getFullYear(), parts.month - 1, parts.day);
    if (target.getTime() < today.getTime()) {
      target = new Date(today.getFullYear() + 1, parts.month - 1, parts.day);
    }
  } else {
    target = new Date(parts.year, parts.month - 1, parts.day);
  }

  const diffDays = Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);
  if (diffDays === 0) return { daysRemaining: 0, label: "Hôm nay" };
  if (diffDays < 0) {
    return { daysRemaining: diffDays, label: `Đã qua ${Math.abs(diffDays)} ngày` };
  }
  return { daysRemaining: diffDays, label: `Còn ${diffDays} ngày` };
}

export function calculateLoveDays(
  anniversaryDate: string,
  now: Date = new Date()
): { daysTogether: number; anniversaryLabel: string; nextMilestoneLabel: string } {
  const parts = parseDateParts(anniversaryDate);
  if (!parts || parts.year === null) {
    return {
      daysTogether: 1,
      anniversaryLabel: "Chưa đặt ngày",
      nextMilestoneLabel: "Chọn ngày bắt đầu yêu để đếm chính xác",
    };
  }

  const today = toLocalMidnight(now);
  const start = new Date(parts.year, parts.month - 1, parts.day);
  const diffDays = Math.max(
    1,
    Math.floor((today.getTime() - start.getTime()) / MS_PER_DAY) + 1
  );
  const anniversaryLabel = `${String(parts.day).padStart(2, "0")} · ${String(parts.month).padStart(2, "0")}`;
  const nextHundred = Math.ceil((diffDays + 1) / 100) * 100;
  const daysToHundred = nextHundred - diffDays;
  const yearly = calculateDaysUntilDate(anniversaryDate, true, now);
  const nextYearCount =
    today.getFullYear() -
    parts.year +
    (new Date(today.getFullYear(), parts.month - 1, parts.day) < today ? 1 : 0);

  const nextMilestoneLabel =
    yearly.daysRemaining <= daysToHundred && nextYearCount >= 1
      ? yearly.daysRemaining === 0
        ? `Hôm nay là kỷ niệm ${nextYearCount} năm bên nhau`
        : `Còn ${yearly.daysRemaining} ngày tới kỷ niệm ${nextYearCount} năm`
      : `Còn ${daysToHundred} ngày tới mốc ${nextHundred} ngày`;

  return { daysTogether: diffDays, anniversaryLabel, nextMilestoneLabel };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsLocalDateTime(dateStr: string, timeStr = "19:00") {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const startDate = new Date(y!, m! - 1, d!, hh || 19, mm || 0, 0);
  const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, "0")}${String(
      dt.getDate()
    ).padStart(2, "0")}T${String(dt.getHours()).padStart(2, "0")}${String(
      dt.getMinutes()
    ).padStart(2, "0")}00`;
  return { start: fmt(startDate), end: fmt(endDate) };
}

export function buildDatePlanIcs(input: {
  id?: string;
  title: string;
  location?: string;
  date: string;
  time?: string;
  description?: string;
}): string {
  const { start, end } = formatIcsLocalDateTime(input.date, input.time || "19:00");
  const uid = `${(input.id || "date").replace(/[^a-zA-Z0-9_-]/g, "")}@love-is-a-small-thing.app`;
  const nowStamp = `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Love is a small thing//Date Planner//VI",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(input.title.trim())}`,
    ...(input.location?.trim() ? [`LOCATION:${escapeIcsText(input.location.trim())}`] : []),
    ...(input.description?.trim() ? [`DESCRIPTION:${escapeIcsText(input.description.trim())}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function buildGoogleCalendarUrl(input: {
  title: string;
  location?: string;
  date: string;
  time?: string;
  description?: string;
}): string {
  const { start, end } = formatIcsLocalDateTime(input.date, input.time || "19:00");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title.trim(),
    dates: `${start}/${end}`,
  });
  if (input.location?.trim()) params.set("location", input.location.trim());
  if (input.description?.trim()) params.set("details", input.description.trim());
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function resolveCityPreset(cityInput: string): CityPreset | null {
  const normalized = cityInput.trim().toLowerCase();
  return (
    SUPPORTED_CITIES.find(
      (c) => c.id === normalized || c.label.toLowerCase() === normalized
    ) ?? null
  );
}

function describeWmoCode(code: number): string {
  if (code === 0) return "Trời quang đãng";
  if (code <= 3) return "Ít mây, nắng nhẹ";
  if (code === 45 || code === 48) return "Có sương mù nhẹ";
  if (code >= 51 && code <= 57) return "Mưa phùn lất phất";
  if (code >= 61 && code <= 62) return "Có mưa rào nhẹ";
  if (code >= 63 && code <= 67) return "Mưa vừa đến mưa to";
  if (code >= 80 && code <= 82) return "Mưa rào rải rác đến nặng hạt";
  if (code >= 95) return "Có dông và gió giật";
  return "Thời tiết nhiều mây";
}

export function classifyWeatherDay(input: {
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  rainProbPct: number;
  windKmh: number;
}): Pick<DateWeatherForecast, "verdict" | "label" | "summary" | "advice"> {
  const { weatherCode, tempMaxC, rainProbPct, windKmh } = input;
  const wmoSummary = describeWmoCode(weatherCode);
  const isSevere =
    weatherCode >= 95 ||
    (weatherCode >= 63 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82);

  if (isSevere || rainProbPct >= 65 || tempMaxC >= 37 || windKmh >= 40) {
    return {
      verdict: "bad",
      label: "Thời tiết xấu",
      summary:
        tempMaxC >= 37
          ? `Nắng nóng gay gắt (${Math.round(tempMaxC)}°C)`
          : `${wmoSummary} (xác suất mưa ${Math.round(rainProbPct)}%)`,
      advice:
        "Trời dễ mưa lớn hoặc oi bức — nên ưu tiên lịch trình trong nhà như quán cà phê ấm, triển lãm hoặc rạp phim.",
    };
  }

  const isLightRain =
    weatherCode === 45 || weatherCode === 48 || (weatherCode >= 51 && weatherCode <= 62);
  if (isLightRain || rainProbPct >= 30 || tempMaxC >= 34) {
    return {
      verdict: "mixed",
      label: "Hơi thất thường",
      summary: `${wmoSummary} (${Math.round(rainProbPct)}% mưa)`,
      advice: "Có thể có mưa nhẹ hoặc nhiều mây — nhớ mang ô gấp và chọn điểm có mái che gần nhau.",
    };
  }

  return {
    verdict: "good",
    label: "Trời đẹp",
    summary: `${wmoSummary} · ${Math.round(rainProbPct)}% mưa`,
    advice: "Trời đẹp, rất hợp đi dạo ngoài trời, chụp ảnh và ngồi quán thoáng.",
  };
}

export function buildSimulatedWeather(
  mode: "good" | "bad",
  cityInput: string,
  date: string
): DateWeatherForecast {
  const preset = resolveCityPreset(cityInput);
  const cityLabel = preset?.label ?? cityInput;
  const metrics =
    mode === "bad"
      ? { weatherCode: 65, tempMinC: 21, tempMaxC: 25, rainProbPct: 85, windKmh: 28 }
      : { weatherCode: 1, tempMinC: 20, tempMaxC: 26, rainProbPct: 10, windKmh: 11 };

  return {
    ...classifyWeatherDay(metrics),
    ...metrics,
    city: cityLabel,
    date,
    source: "simulation",
  };
}

export function buildUnavailableWeatherForecast(
  cityLabel: string,
  date: string,
  reason: string
): DateWeatherForecast {
  return {
    verdict: "unavailable",
    label: "Chưa có dự báo",
    summary: reason,
    advice:
      "Dự báo chi tiết chỉ khả dụng trong 16 ngày tới — bạn vẫn có thể chọn phương án trong nhà hoặc xem trước theo thời tiết giả lập.",
    tempMinC: null,
    tempMaxC: null,
    rainProbPct: null,
    windKmh: null,
    weatherCode: null,
    city: cityLabel,
    date,
    source: "unavailable",
  };
}

export async function fetchDateWeather({
  city,
  date,
}: {
  city: string;
  date: string;
}): Promise<DateWeatherForecast> {
  const preset = resolveCityPreset(city);
  const fallbackLabel = preset?.label ?? city.trim();

  try {
    let coords: CityPreset | null = preset;
    if (!coords) {
      const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
      geoUrl.searchParams.set("name", city.trim());
      geoUrl.searchParams.set("count", "1");
      geoUrl.searchParams.set("language", "vi");
      const geoRes = await fetch(geoUrl.toString(), {
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 1800 },
      });
      if (!geoRes.ok) {
        return buildUnavailableWeatherForecast(fallbackLabel, date, "Không tìm thấy tọa độ thành phố này.");
      }
      const geoData = (await geoRes.json()) as {
        results?: Array<{ name: string; latitude: number; longitude: number; timezone?: string }>;
      };
      const first = geoData.results?.[0];
      if (!first) {
        return buildUnavailableWeatherForecast(fallbackLabel, date, "Không tìm thấy thành phố này.");
      }
      coords = {
        id: "custom",
        label: first.name,
        latitude: first.latitude,
        longitude: first.longitude,
        timezone: first.timezone || "Asia/Bangkok",
      };
    }

    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(coords.latitude));
    url.searchParams.set("longitude", String(coords.longitude));
    url.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max"
    );
    url.searchParams.set("timezone", coords.timezone);
    url.searchParams.set("start_date", date);
    url.searchParams.set("end_date", date);

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      return buildUnavailableWeatherForecast(
        coords.label,
        date,
        res.status === 400
          ? "Ngày hẹn nằm ngoài khoảng dự báo 16 ngày tới."
          : "Không lấy được dữ liệu thời tiết lúc này."
      );
    }

    const payload = (await res.json()) as {
      daily?: {
        weather_code?: Array<number | null>;
        temperature_2m_max?: Array<number | null>;
        temperature_2m_min?: Array<number | null>;
        precipitation_probability_max?: Array<number | null>;
        wind_speed_10m_max?: Array<number | null>;
      };
    };
    const daily = payload.daily;
    const weatherCode = daily?.weather_code?.[0];
    const tempMaxC = daily?.temperature_2m_max?.[0];
    const tempMinC = daily?.temperature_2m_min?.[0];
    const rainProbPct = daily?.precipitation_probability_max?.[0] ?? 0;
    const windKmh = daily?.wind_speed_10m_max?.[0] ?? 0;

    if (weatherCode == null || tempMaxC == null || tempMinC == null) {
      return buildUnavailableWeatherForecast(coords.label, date, "Chưa có dữ liệu chi tiết cho ngày này.");
    }

    return {
      ...classifyWeatherDay({ weatherCode, tempMaxC, tempMinC, rainProbPct, windKmh }),
      tempMinC: Math.round(tempMinC),
      tempMaxC: Math.round(tempMaxC),
      rainProbPct: Math.round(rainProbPct),
      windKmh: Math.round(windKmh),
      weatherCode,
      city: coords.label,
      date,
      source: "live",
    };
  } catch {
    return buildUnavailableWeatherForecast(
      fallbackLabel,
      date,
      "Kết nối tới dịch vụ thời tiết bị gián đoạn hoặc quá thời gian chờ."
    );
  }
}

export function generateDateSuggestions(params: {
  cityId: string;
  timeOfDay: DateTimeOfDay;
  mood: DateMood;
  weatherVerdict: WeatherVerdict;
  handbook: HandbookContext;
}): DateSuggestion[] {
  const { cityId, timeOfDay, mood, weatherVerdict, handbook } = params;
  const preset = resolveCityPreset(cityId);
  const cityLabel = preset?.label ?? (cityId.trim() || "Hà Nội");

  const rawPool: readonly RawSuggestionTemplate[] = preset
    ? CITY_DATE_TEMPLATES.filter((t) => t.cityId === preset.id)
    : buildGenericCityTemplates(cityLabel);

  const normalizedAllergies = handbook.allergies.map((a) => a.toLowerCase());
  const safeTemplates = rawPool.filter(
    (t) =>
      !t.allergenTags.some((tag) =>
        normalizedAllergies.some((allergy) => allergy.includes(tag.toLowerCase()))
      )
  );
  const weatherFiltered =
    weatherVerdict === "bad"
      ? safeTemplates.filter((t) => t.setting === "indoor")
      : safeTemplates;
  const pool = weatherFiltered.length > 0 ? weatherFiltered : safeTemplates;

  const scored = [...pool].sort((a, b) => {
    const score = (tpl: RawSuggestionTemplate) =>
      (tpl.mood === mood ? 4 : 0) +
      (tpl.bestTimes.includes(timeOfDay) ? 2 : 0) +
      (weatherVerdict === "bad" && tpl.setting === "indoor" ? 10 : 0) +
      (weatherVerdict === "good" && tpl.setting !== "indoor" ? 3 : 0);
    return score(b) - score(a);
  });

  const primaryDrink = handbook.favoriteDrinks[0];
  const primaryHobby = handbook.hobbies[0];

  return scored.slice(0, 3).map((tpl) => {
    const matchedPreferences: string[] = [];
    const itinerary: ItineraryStop[] = tpl.stops.map((stop) => {
      let note = stop.note;
      if (stop.usesDrinkPreference && primaryDrink) {
        note = `${note} · Gọi đúng gu: ${primaryDrink}`;
        if (!matchedPreferences.includes(primaryDrink)) matchedPreferences.push(primaryDrink);
      }
      if (stop.usesHobbyPreference && primaryHobby) {
        note = `${note} · Hợp sở thích: ${primaryHobby}`;
        if (!matchedPreferences.includes(primaryHobby)) matchedPreferences.push(primaryHobby);
      }
      return {
        time: stop.offsetLabel[timeOfDay],
        title: stop.title,
        place: stop.place,
        note,
        isIndoor: stop.isIndoor,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.mapsQuery)}`,
      };
    });

    const checklist = [...tpl.baseChecklist];
    if (weatherVerdict === "bad" || weatherVerdict === "mixed") {
      checklist.unshift("Mang ô gấp & áo mưa gọn");
    }

    return {
      id: tpl.id,
      title: tpl.title,
      setting: tpl.setting,
      cityLabel,
      mood: tpl.mood,
      weatherFitNote:
        weatherVerdict === "bad"
          ? "Phù hợp ngày thời tiết xấu: ưu tiên các điểm trong nhà có mái che."
          : weatherVerdict === "mixed"
            ? "Kết hợp điểm gần nhau có mái che để linh hoạt khi trời chuyển mưa."
            : "Lịch trình cân bằng theo sở thích và thời tiết ngày hẹn.",
      avoidedAllergies: [...handbook.allergies],
      matchedPreferences,
      checklist,
      itinerary,
    };
  });
}
