import type { CalendarDate } from "./calculate";

/** A date some days later, or earlier if negative. */
export function addDays(
  { year, month, day }: CalendarDate,
  days: number,
): CalendarDate {
  const moved = new Date(Date.UTC(year, month - 1, day + days));
  return {
    year: moved.getUTCFullYear(),
    month: moved.getUTCMonth() + 1,
    day: moved.getUTCDate(),
  };
}

export function isSameDate(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/** A date in words, such as "Tuesday, 29 December 2026". */
export function formatDate({ year, month, day }: CalendarDate): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
    .format(new Date(Date.UTC(year, month - 1, day)))
    .replace(/^(\w+),? /, "$1, ");
}

/** A moment on a time zone's clock, such as "16:05" or "4:05 pm". */
export function formatTime(
  moment: Date,
  timeZone: string,
  uses24HourClock: boolean,
): string {
  const text = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(moment);
  const [hour, minute] = (text.match(/\d+/g) ?? []).map(Number);
  // Some versions of Intl call midnight 24:00.
  const hours = hour % 24;
  const minutes = String(minute).padStart(2, "0");
  return uses24HourClock
    ? `${String(hours).padStart(2, "0")}:${minutes}`
    : `${hours % 12 || 12}:${minutes} ${hours < 12 ? "am" : "pm"}`;
}

/** The time left until a moment, such as "2 hours 5 minutes". */
export function formatTimeLeft(now: Date, until: Date): string {
  const total = Math.max(
    0,
    Math.ceil((until.getTime() - now.getTime()) / 60_000),
  );
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const parts = [
    hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
    (minutes > 0 || hours === 0) &&
      `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
  ];
  return parts.filter(Boolean).join(" ");
}
