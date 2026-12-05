import { describe, expect, it } from "vitest";
import { GET as getIcsRoute } from "@/app/api/dates/ics/route";
import { buildDatePlanIcs, buildGoogleCalendarUrl } from "@/lib/date-planner/ics";
import {
  calculateDaysUntilDate,
  calculateLoveDays,
} from "@/lib/date-planner/milestones";

describe("Slice 4: Love day counter & milestone calculations", () => {
  it("computes total days together and next milestone label accurately", () => {
    const now = new Date(2026, 11, 3); // 2026-12-03 local
    const summary = calculateLoveDays("2026-01-18", now);
    expect(summary.daysTogether).toBe(320);
    expect(summary.anniversaryLabel).toBe("18 · 01");
    expect(summary.nextMilestoneLabel).toContain("46 ngày");
  });

  it("computes recurring yearly countdown correctly", () => {
    const now = new Date(2026, 11, 3); // 2026-12-03
    const sameDay = calculateDaysUntilDate("2026-12-03", true, now);
    expect(sameDay.daysRemaining).toBe(0);
    expect(sameDay.label).toBe("Hôm nay");

    const nextYear = calculateDaysUntilDate("2025-03-14", true, now);
    expect(nextYear.daysRemaining).toBeGreaterThan(0);
    expect(nextYear.label).toContain("Còn ");
  });
});

describe("Slice 4: RFC 5545 .ics export & Google Calendar URL", () => {
  it("builds valid CRLF .ics event and Google Calendar TEMPLATE URL", () => {
    const ics = buildDatePlanIcs({
      id: "plan-1",
      title: "Ăn tối Hồ Tây, Hà Nội",
      location: "Phố Trúc Bạch",
      date: "2026-12-05",
      time: "19:30",
      description: "Mang áo khoác mỏng",
    });

    expect(ics).toContain("\r\n");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261205T193000");
    expect(ics).toContain("DTEND:20261205T213000");
    expect(ics).toContain("SUMMARY:Ăn tối Hồ Tây\\, Hà Nội");
    expect(ics).toContain("END:VCALENDAR");

    const gcal = buildGoogleCalendarUrl({
      title: "Ăn tối Hồ Tây",
      date: "2026-12-05",
      time: "19:30",
      location: "Phố Trúc Bạch",
    });
    expect(gcal).toContain("https://calendar.google.com/calendar/render?");
    expect(gcal).toContain("action=TEMPLATE");
    expect(gcal).toContain("20261205T193000%2F20261205T213000");
  });

  it("serves valid .ics from GET /api/dates/ics and rejects invalid query params", async () => {
    const okRes = await getIcsRoute(
      new Request(
        "http://localhost:3000/api/dates/ics?title=Hen+Ho&date=2026-12-05&time=18:00"
      )
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Content-Type")).toContain("text/calendar");
    const body = await okRes.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("SUMMARY:Hen Ho");

    const badRes = await getIcsRoute(
      new Request("http://localhost:3000/api/dates/ics?title=&date=bad")
    );
    expect(badRes.status).toBe(400);
  });
});
