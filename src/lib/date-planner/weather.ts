export type WeatherVerdict = "good" | "mixed" | "bad" | "unavailable";

export interface CityPreset {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export const SUPPORTED_CITIES: readonly CityPreset[] = [
  {
    id: "hanoi",
    label: "Hà Nội",
    latitude: 21.0285,
    longitude: 105.8542,
    timezone: "Asia/Bangkok",
  },
  {
    id: "hcmc",
    label: "TP.HCM",
    latitude: 10.8231,
    longitude: 106.6297,
    timezone: "Asia/Bangkok",
  },
  {
    id: "danang",
    label: "Đà Nẵng",
    latitude: 16.0544,
    longitude: 108.2022,
    timezone: "Asia/Bangkok",
  },
  {
    id: "dalat",
    label: "Đà Lạt",
    latitude: 11.9404,
    longitude: 108.4583,
    timezone: "Asia/Bangkok",
  },
  {
    id: "haiphong",
    label: "Hải Phòng",
    latitude: 20.8449,
    longitude: 106.6881,
    timezone: "Asia/Bangkok",
  },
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
  source: "open-meteo" | "unavailable" | "simulation";
}

export interface WeatherClassificationInput {
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  rainProbPct: number;
  windKmh: number;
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

/**
 * Classifies a day's forecast into good / mixed / bad for couple date planning.
 */
export function classifyWeatherDay(
  input: WeatherClassificationInput
): Pick<DateWeatherForecast, "verdict" | "label" | "summary" | "advice"> {
  const { weatherCode, tempMaxC, rainProbPct, windKmh } = input;
  const wmoSummary = describeWmoCode(weatherCode);

  const isSevereWmo =
    weatherCode >= 95 ||
    (weatherCode >= 63 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82);

  if (
    isSevereWmo ||
    rainProbPct >= 65 ||
    tempMaxC >= 37 ||
    windKmh >= 40
  ) {
    const reason =
      tempMaxC >= 37
        ? `Nắng nóng gay gắt (${Math.round(tempMaxC)}°C)`
        : `${wmoSummary} (xác suất mưa ${Math.round(rainProbPct)}%)`;

    return {
      verdict: "bad",
      label: "Thời tiết xấu",
      summary: reason,
      advice:
        "Trời dễ mưa lớn hoặc oi bức — nên ưu tiên lịch trình trong nhà (quán cà phê ấm, triển lãm, rạp phim, nấu ăn tại nhà).",
    };
  }

  const isLightRainWmo =
    weatherCode === 45 ||
    weatherCode === 48 ||
    (weatherCode >= 51 && weatherCode <= 62);

  if (isLightRainWmo || rainProbPct >= 30 || tempMaxC >= 34) {
    return {
      verdict: "mixed",
      label: "Hơi thất thường",
      summary: `${wmoSummary} (${Math.round(rainProbPct)}% mưa)`,
      advice:
        "Có thể có mưa nhẹ hoặc nhiều mây — nhớ mang ô gấp và chọn điểm có mái che gần nhau.",
    };
  }

  return {
    verdict: "good",
    label: "Trời đẹp",
    summary: `${wmoSummary} · ${Math.round(rainProbPct)}% mưa`,
    advice:
      "Trời đẹp, rất hợp đi dạo ngoài trời, chụp ảnh film và ngồi quán mở thoáng.",
  };
}

export function resolveCityPreset(cityInput: string): CityPreset | null {
  const normalized = cityInput.trim().toLowerCase();
  return (
    SUPPORTED_CITIES.find(
      (c) =>
        c.id === normalized ||
        c.label.toLowerCase() === normalized
    ) ?? null
  );
}

export function buildSimulatedWeather(
  mode: "good" | "bad",
  cityInput: string,
  date: string
): DateWeatherForecast {
  const preset = resolveCityPreset(cityInput);
  const cityLabel = preset?.label ?? cityInput;

  if (mode === "bad") {
    const metrics = {
      weatherCode: 65,
      tempMinC: 21,
      tempMaxC: 25,
      rainProbPct: 85,
      windKmh: 28,
    };
    return {
      ...classifyWeatherDay(metrics),
      ...metrics,
      city: cityLabel,
      date,
      source: "simulation",
    };
  }

  const metrics = {
    weatherCode: 1,
    tempMinC: 20,
    tempMaxC: 26,
    rainProbPct: 10,
    windKmh: 11,
  };
  return {
    ...classifyWeatherDay(metrics),
    ...metrics,
    city: cityLabel,
    date,
    source: "simulation",
  };
}

function unavailableForecast(
  cityLabel: string,
  date: string,
  reason: string
): DateWeatherForecast {
  return {
    verdict: "unavailable",
    label: "Chưa có dự báo",
    summary: reason,
    advice:
      "Open-Meteo chỉ hỗ trợ dự báo tối đa 16 ngày tới — bạn vẫn có thể chọn phương án dự phòng trong nhà hoặc thử chế độ xem trước thời tiết.",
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

async function resolveCoordinates(cityInput: string): Promise<{
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
} | null> {
  const preset = resolveCityPreset(cityInput);
  if (preset) {
    return preset;
  }

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", cityInput.trim());
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "vi");

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 1800 },
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      latitude: number;
      longitude: number;
      timezone?: string;
    }>;
  };
  const first = data.results?.[0];
  if (!first) return null;

  return {
    label: first.name,
    latitude: first.latitude,
    longitude: first.longitude,
    timezone: first.timezone || "Asia/Bangkok",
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
    const coords = await resolveCoordinates(city);
    if (!coords) {
      return unavailableForecast(
        fallbackLabel,
        date,
        "Không tìm thấy tọa độ thành phố này."
      );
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
      return unavailableForecast(
        coords.label,
        date,
        res.status === 400
          ? "Ngày hẹn nằm ngoài khoảng dự báo 16 ngày của Open-Meteo."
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

    if (
      weatherCode == null ||
      tempMaxC == null ||
      tempMinC == null
    ) {
      return unavailableForecast(
        coords.label,
        date,
        "Chưa có dữ liệu chi tiết cho ngày này."
      );
    }

    const classification = classifyWeatherDay({
      weatherCode,
      tempMaxC,
      tempMinC,
      rainProbPct,
      windKmh,
    });

    return {
      ...classification,
      tempMinC: Math.round(tempMinC),
      tempMaxC: Math.round(tempMaxC),
      rainProbPct: Math.round(rainProbPct),
      windKmh: Math.round(windKmh),
      weatherCode,
      city: coords.label,
      date,
      source: "open-meteo",
    };
  } catch {
    return unavailableForecast(
      fallbackLabel,
      date,
      "Kết nối tới Open-Meteo bị gián đoạn hoặc quá thời gian chờ."
    );
  }
}
