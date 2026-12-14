"use client";

import { useMemo, useState } from "react";
import { CloudRain, CloudSun, Search, Sparkles } from "lucide-react";
import {
  SUPPORTED_CITIES,
  buildSimulatedWeather,
  generateDateSuggestions,
  type DateMood,
  type DateSuggestion,
  type DateTimeOfDay,
  type DateWeatherForecast,
  type HandbookContext,
} from "@/lib/domain/dates";
import { toLocalDateKey } from "@/lib/domain/streak";

interface WeatherSuggestionsPanelProps {
  handbook: HandbookContext;
  readOnly: boolean;
  onApplySuggestion: (suggestion: DateSuggestion, date: string) => Promise<void>;
}

export function WeatherSuggestionsPanel({
  handbook,
  readOnly,
  onApplySuggestion,
}: WeatherSuggestionsPanelProps) {
  const [cityInput, setCityInput] = useState("hanoi");
  const [customCity, setCustomCity] = useState("");
  const [date, setDate] = useState(() => toLocalDateKey(new Date()));
  const [timeOfDay, setTimeOfDay] = useState<DateTimeOfDay>("evening");
  const [mood, setMood] = useState<DateMood>("romantic");
  const [forecast, setForecast] = useState<DateWeatherForecast>(() =>
    buildSimulatedWeather("good", "hanoi", toLocalDateKey(new Date()))
  );
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [appliedMessage, setAppliedMessage] = useState<string | null>(null);

  const activeCity = customCity.trim() || cityInput;

  const fetchForecast = async (targetCity: string, targetDate: string) => {
    setLoadingWeather(true);
    setWeatherError(null);
    try {
      const res = await fetch(
        `/api/weather?city=${encodeURIComponent(targetCity)}&date=${encodeURIComponent(targetDate)}`
      );
      const data = (await res.json()) as DateWeatherForecast & {
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(
          data.error?.message || "Không lấy được dự báo thời tiết lúc này."
        );
      }
      setForecast(data);
    } catch (err) {
      setWeatherError(
        err instanceof Error
          ? err.message
          : "Không tải được dự báo thời tiết. Bạn có thể chọn thử chế độ thời tiết bên dưới."
      );
    } finally {
      setLoadingWeather(false);
    }
  };

  const suggestions = useMemo(
    () =>
      generateDateSuggestions({
        cityId: activeCity,
        timeOfDay,
        mood,
        weatherVerdict: forecast.verdict,
        handbook,
      }),
    [activeCity, forecast.verdict, handbook, mood, timeOfDay]
  );

  const handleApply = async (suggestion: DateSuggestion) => {
    setWeatherError(null);
    setAppliedMessage(null);
    try {
      await onApplySuggestion(suggestion, date);
      setAppliedMessage(`Đã áp dụng "${suggestion.title}" vào Lịch hẹn!`);
    } catch (err) {
      setWeatherError(
        err instanceof Error ? err.message : "Chưa áp dụng được lịch trình này."
      );
    }
  };

  return (
    <section
      aria-label="Dự báo thời tiết và gợi ý điểm hẹn"
      className="divide-y divide-border-hairline overflow-hidden rounded-[24px] border border-border-hairline bg-surface-card shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
    >
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <CloudSun className="h-4 w-4 text-accent" />
          <h2 className="text-base font-semibold text-ink-primary">
            Gợi ý theo thời tiết & Sổ tay
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUPPORTED_CITIES.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                setCustomCity("");
                setCityInput(city.id);
                setForecast(buildSimulatedWeather("good", city.id, date));
              }}
              className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                !customCity.trim() && cityInput === city.id
                  ? "bg-accent text-white"
                  : "border border-border-hairline bg-surface-subtle text-ink-primary hover:bg-border-hairline"
              }`}
            >
              {city.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchForecast(activeCity, date);
          }}
          className="space-y-2"
        >
          <input
            type="text"
            aria-label="Thành phố hoặc điểm đến khác"
            placeholder="Nhập thành phố khác (vd: Sa Pa, Huế)"
            value={customCity}
            onChange={(e) => setCustomCity(e.target.value)}
            className="min-h-[44px] w-full rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
          />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input
              type="date"
              aria-label="Ngày xem dự báo"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingWeather}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(225,29,72,0.2)] hover:bg-accent-hover disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{loadingWeather ? "Đang xem..." : "Xem dự báo"}</span>
            </button>
          </div>
        </form>

        <div className="space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setForecast(buildSimulatedWeather("good", activeCity, date))
              }
              className="min-h-[36px] rounded-full border border-border-hairline bg-surface-subtle px-3.5 py-1 font-medium text-ink-primary hover:bg-border-hairline"
            >
              Trời đẹp
            </button>
            <button
              type="button"
              onClick={() =>
                setForecast(buildSimulatedWeather("bad", activeCity, date))
              }
              className="min-h-[36px] rounded-full border border-border-hairline bg-surface-subtle px-3.5 py-1 font-medium text-ink-primary hover:bg-border-hairline"
            >
              Trời mưa xấu
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Khung giờ"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value as DateTimeOfDay)}
              className="min-h-[40px] rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3 py-1 font-medium text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
            >
              <option value="morning">Buổi sáng</option>
              <option value="afternoon">Buổi chiều</option>
              <option value="evening">Buổi tối</option>
            </select>

            <select
              aria-label="Không khí buổi hẹn"
              value={mood}
              onChange={(e) => setMood(e.target.value as DateMood)}
              className="min-h-[40px] rounded-[16px] border border-border-hairline bg-surface-subtle/60 px-3 py-1 font-medium text-ink-primary focus:border-accent focus:bg-surface-card focus:outline-none"
            >
              <option value="romantic">Lãng mạn</option>
              <option value="chill">Nhẹ nhàng</option>
              <option value="foodie">Ẩm thực</option>
            </select>
          </div>
        </div>

        {weatherError && (
          <p role="alert" className="text-xs text-danger">
            {weatherError}
          </p>
        )}

        <div
          className={`flex items-start gap-2.5 rounded-[18px] border p-3.5 text-xs ${
            forecast.verdict === "bad"
              ? "border-ochre/25 bg-ochre-soft text-ochre"
              : "border-sage/25 bg-sage-soft text-sage"
          }`}
        >
          {forecast.verdict === "bad" ? (
            <CloudRain className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CloudSun className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span>{forecast.label}</span>
              <span className="text-ink-primary">· {forecast.city}</span>
            </div>
            <p className="text-ink-primary">{forecast.summary}</p>
            <p className="text-ink-secondary">{forecast.advice}</p>
          </div>
        </div>

        {appliedMessage && (
          <p
            role="status"
            className="rounded-[16px] bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage"
          >
            {appliedMessage}
          </p>
        )}
      </div>

      <ul className="divide-y divide-border-hairline">
        {suggestions.map((item) => (
          <li key={item.id} className="space-y-2.5 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-medium text-ink-secondary">
                    {item.setting === "indoor"
                      ? "Trong nhà · Không lo ướt mưa"
                      : item.setting === "outdoor"
                        ? "Ngoài trời thoáng"
                        : "Linh hoạt"}
                  </span>
                  <span>{item.cityLabel}</span>
                </div>
                <h3 className="mt-1 font-sans text-base font-semibold text-ink-primary">
                  {item.title}
                </h3>
              </div>

              <button
                type="button"
                disabled={readOnly}
                onClick={() => void handleApply(item)}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Áp dụng vào Lịch hẹn</span>
              </button>
            </div>

            <p className="text-xs text-ink-secondary">{item.weatherFitNote}</p>

            {item.avoidedAllergies.length > 0 && (
              <p className="text-xs text-accent-ink">
                Đã lọc tránh dị ứng: {item.avoidedAllergies.join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
