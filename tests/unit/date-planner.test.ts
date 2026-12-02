import { describe, expect, it } from "vitest";
import {
  buildSimulatedWeather,
  classifyWeatherDay,
} from "@/lib/date-planner/weather";
import {
  generateDateSuggestions,
  type HandbookContext,
} from "@/lib/date-planner/suggestions";

const SAMPLE_HANDBOOK: HandbookContext = {
  allergies: ["Hải sản có vỏ (tôm, cua)", "Đậu phộng"],
  dislikes: ["Hành lá, rau mùi"],
  favoriteFoods: ["Mì lạnh Hàn Quốc"],
  favoriteDrinks: ["Trà ô long nhài sữa · 30% đường · ít đá"],
  hobbies: ["Chụp ảnh film"],
};

describe("classifyWeatherDay", () => {
  it("marks heavy rain / storm / extreme heat as bad weather", () => {
    const storm = classifyWeatherDay({
      weatherCode: 95,
      tempMinC: 22,
      tempMaxC: 27,
      rainProbPct: 85,
      windKmh: 32,
    });
    expect(storm.verdict).toBe("bad");
    expect(storm.label).toBe("Thời tiết xấu");

    const heat = classifyWeatherDay({
      weatherCode: 1,
      tempMinC: 28,
      tempMaxC: 38,
      rainProbPct: 10,
      windKmh: 12,
    });
    expect(heat.verdict).toBe("bad");
  });

  it("marks light drizzle or moderate rain probability as mixed weather", () => {
    const drizzle = classifyWeatherDay({
      weatherCode: 53,
      tempMinC: 20,
      tempMaxC: 26,
      rainProbPct: 45,
      windKmh: 15,
    });
    expect(drizzle.verdict).toBe("mixed");
    expect(drizzle.label).toBe("Hơi thất thường");
  });

  it("marks clear/mild day with low rain probability as good weather", () => {
    const clear = classifyWeatherDay({
      weatherCode: 1,
      tempMinC: 19,
      tempMaxC: 26,
      rainProbPct: 10,
      windKmh: 10,
    });
    expect(clear.verdict).toBe("good");
    expect(clear.label).toBe("Trời đẹp");

    const simBad = buildSimulatedWeather("bad", "hanoi", "2026-12-05");
    expect(simBad.verdict).toBe("bad");
    expect(simBad.source).toBe("simulation");
  });
});

describe("generateDateSuggestions", () => {
  it("returns indoor-only suggestions and umbrella checklist when weather is bad", () => {
    const results = generateDateSuggestions({
      cityId: "hanoi",
      timeOfDay: "evening",
      mood: "romantic",
      weatherVerdict: "bad",
      handbook: SAMPLE_HANDBOOK,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results.every((item) => item.setting === "indoor")).toBe(true);
    expect(results[0].checklist[0]).toContain("ô gấp");
  });

  it("filters out templates conflicting with handbook allergies", () => {
    const results = generateDateSuggestions({
      cityId: "hanoi",
      timeOfDay: "evening",
      mood: "foodie",
      weatherVerdict: "good",
      handbook: SAMPLE_HANDBOOK,
    });

    expect(
      results.some((item) => item.id === "hn-foodie-seafood-trap")
    ).toBe(false);
    expect(results[0].avoidedAllergies).toContain("Hải sản có vỏ (tôm, cua)");
  });

  it("personalizes stop notes with favorite drink/hobby and valid Google Maps URLs", () => {
    const results = generateDateSuggestions({
      cityId: "hanoi",
      timeOfDay: "evening",
      mood: "romantic",
      weatherVerdict: "good",
      handbook: SAMPLE_HANDBOOK,
    });

    expect(results.length).toBeGreaterThan(0);
    const first = results[0];
    expect(first.matchedPreferences.length).toBeGreaterThan(0);
    for (const stop of first.itinerary) {
      expect(stop.mapsUrl).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    }
  });
});
