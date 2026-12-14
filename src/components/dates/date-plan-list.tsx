"use client";

import { CalendarPlus, Camera, Check, ExternalLink, MapPin } from "lucide-react";
import {
  buildGoogleCalendarUrl,
  type FirestoreDatePlan,
} from "@/lib/domain/dates";

function buildGoogleMapsSearchUrl(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.trim())}`;
}

interface DatePlanListProps {
  plans: readonly FirestoreDatePlan[];
  readOnly: boolean;
  onToggleChecklist: (plan: FirestoreDatePlan, itemId: string) => Promise<void>;
  onSaveAsMemory: (plan: FirestoreDatePlan) => Promise<void>;
  savedMemoryIds: ReadonlySet<string>;
}

function formatDisplayDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function DatePlanList({
  plans,
  readOnly,
  onToggleChecklist,
  onSaveAsMemory,
  savedMemoryIds,
}: DatePlanListProps) {
  return (
    <section aria-label="Danh sách lịch hẹn" className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-sans text-[15px] font-semibold text-ink-primary">
          Lịch hẹn sắp tới
        </h2>
        <span className="font-sans tabular-nums text-xs text-ink-muted">
          {plans.length} lịch
        </span>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-[24px] border border-border-hairline bg-surface-card p-8 text-center shadow-[0_4px_18px_rgba(17,24,39,0.04)]">
          <p className="text-sm font-medium text-ink-primary">
            Chưa có lịch hẹn nào
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Tạo buổi hẹn mới hoặc áp dụng lịch trình gợi ý theo thời tiết.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {plans.map((plan) => {
            const icsParams = new URLSearchParams({
              title: plan.title,
              date: plan.date,
              time: plan.time || "19:00",
              ...(plan.location ? { location: plan.location } : {}),
            });
            const icsHref = `/api/dates/ics?${icsParams.toString()}`;
            const gcalHref = buildGoogleCalendarUrl({
              title: plan.title,
              location: plan.location,
              date: plan.date,
              time: plan.time || "19:00",
            });
            const alreadySaved = savedMemoryIds.has(plan.id);

            return (
              <li
                key={plan.id}
                className="space-y-3 rounded-[24px] border border-border-hairline bg-surface-card p-4 shadow-[0_4px_18px_rgba(17,24,39,0.04)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="tabular-nums font-semibold text-accent-ink">
                        {formatDisplayDate(plan.date)} · {plan.time}
                      </span>
                      <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-medium text-ink-secondary">
                        {plan.statusLabel}
                      </span>
                    </div>
                    <h3 className="font-sans text-[17px] font-semibold leading-snug text-ink-primary">
                      {plan.title}
                    </h3>
                    {plan.location && (
                      <a
                        href={buildGoogleMapsSearchUrl(plan.location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Mở ${plan.location} trên Google Maps`}
                        className="inline-flex items-center gap-1 text-xs text-ink-secondary underline-offset-2 transition-colors hover:text-accent hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                        <span>{plan.location}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                      </a>
                    )}
                  </div>
                </div>

                {plan.itinerary.length > 0 && (
                  <ul className="space-y-1.5 border-t border-border-hairline pt-3 text-xs text-ink-secondary">
                    {plan.itinerary.map((stop, idx) => (
                      <li key={`${plan.id}-stop-${idx}`} className="flex gap-2">
                        <span className="font-sans tabular-nums shrink-0 font-semibold text-ink-primary">
                          {stop.time}
                        </span>
                        <span className="min-w-0">
                          <strong className="font-semibold text-ink-primary">
                            {stop.title}
                          </strong>
                          {stop.place ? ` (${stop.place})` : ""} — {stop.note}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {plan.checklist.length > 0 && (
                  <div className="space-y-1.5 border-t border-border-hairline pt-3">
                    {plan.checklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex min-h-[30px] cursor-pointer items-center gap-2 text-xs text-ink-primary"
                      >
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={item.done}
                          onChange={() => void onToggleChecklist(plan, item.id)}
                          className="h-4 w-4 accent-[var(--accent-primary)]"
                        />
                        <span className={item.done ? "line-through text-ink-muted" : ""}>
                          {item.text}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-border-hairline pt-3">
                  <button
                    type="button"
                    disabled={readOnly || alreadySaved}
                    onClick={() => void onSaveAsMemory(plan)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1.5 text-[11px] font-semibold text-accent-ink transition-colors hover:bg-accent hover:text-white disabled:opacity-60"
                  >
                    {alreadySaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Đã lưu thành kỷ niệm</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        <span>Lưu thành kỷ niệm</span>
                      </>
                    )}
                  </button>

                  <a
                    href={icsHref}
                    download
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-1.5 text-[11px] font-semibold text-ink-primary transition-colors hover:bg-border-hairline"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-accent" />
                    <span>Lưu vào lịch điện thoại</span>
                  </a>

                  <a
                    href={gcalHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-1.5 text-[11px] font-semibold text-ink-primary transition-colors hover:bg-border-hairline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Thêm lên lịch mạng</span>
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
