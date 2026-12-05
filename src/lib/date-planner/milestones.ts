export interface LoveDaysSummary {
  daysTogether: number;
  anniversaryLabel: string;
  nextMilestoneLabel: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateParts(isoDate: string): {
  year: number | null;
  month: number;
  day: number;
} | null {
  const trimmed = isoDate.trim();
  const fullMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  const shortMatch = /^(\d{2})\/(\d{2})$/.exec(trimmed);
  if (shortMatch) {
    const day = Number(shortMatch[1]);
    const month = Number(shortMatch[2]);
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
  if (!parts) {
    return { daysRemaining: 0, label: "Chưa đặt ngày" };
  }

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
  if (diffDays === 0) {
    return { daysRemaining: 0, label: "Hôm nay" };
  }
  if (diffDays < 0) {
    return {
      daysRemaining: diffDays,
      label: `Đã qua ${Math.abs(diffDays)} ngày`,
    };
  }
  return { daysRemaining: diffDays, label: `Còn ${diffDays} ngày` };
}

export function calculateLoveDays(
  anniversaryDate: string,
  now: Date = new Date()
): LoveDaysSummary {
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

  const anniversaryLabel = `${String(parts.day).padStart(2, "0")} · ${String(
    parts.month
  ).padStart(2, "0")}`;

  // Compute upcoming 100-day or yearly anniversary milestone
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

  return {
    daysTogether: diffDays,
    anniversaryLabel,
    nextMilestoneLabel,
  };
}
