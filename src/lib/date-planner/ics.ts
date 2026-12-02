export interface IcsDateInput {
  id?: string;
  title: string;
  location?: string;
  date: string;
  time?: string;
  description?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsLocalDateTime(dateStr: string, timeStr = "19:00"): {
  start: string;
  end: string;
} {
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

  return {
    start: fmt(startDate),
    end: fmt(endDate),
  };
}

export function buildDatePlanIcs(input: IcsDateInput): string {
  const { start, end } = formatIcsLocalDateTime(
    input.date,
    input.time || "19:00"
  );
  const uid = `${(input.id || "date").replace(/[^a-zA-Z0-9_-]/g, "")}@love-is-a-small-thing.app`;
  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  const lines = [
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
    ...(input.location?.trim()
      ? [`LOCATION:${escapeIcsText(input.location.trim())}`]
      : []),
    ...(input.description?.trim()
      ? [`DESCRIPTION:${escapeIcsText(input.description.trim())}`]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return lines.join("\r\n");
}

export function buildGoogleCalendarUrl(input: IcsDateInput): string {
  const { start, end } = formatIcsLocalDateTime(
    input.date,
    input.time || "19:00"
  );
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title.trim(),
    dates: `${start}/${end}`,
  });
  if (input.location?.trim()) {
    params.set("location", input.location.trim());
  }
  if (input.description?.trim()) {
    params.set("details", input.description.trim());
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
