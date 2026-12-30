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

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The day of the week, from 0 for Sunday to 6 for Saturday. */
function weekdayOf({ year, month, day }: CalendarDate): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** The same day some months later, or the month's last day if it is shorter. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const first = new Date(Date.UTC(date.year, date.month - 1 + months, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth() + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The dates of a date's week, which starts on a day from 0 for Sunday. */
export function weekOf(date: CalendarDate, firstDay: number): CalendarDate[] {
  const start = addDays(date, -((weekdayOf(date) - firstDay + 7) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/** The dates of a date's month. */
export function monthOf({ year, month }: CalendarDate): CalendarDate[] {
  return Array.from({ length: daysInMonth(year, month) }, (_, index) => ({
    year,
    month,
    day: index + 1,
  }));
}

/** A month in words, such as "February 2027". */
export function formatMonth({ year, month }: CalendarDate): string {
  return `${monthNames[month - 1]} ${year}`;
}

/** Two dates in words, such as "28 Dec 2026 to 3 Jan 2027". */
export function formatDateRange(from: CalendarDate, to: CalendarDate): string {
  const short = ({ month }: CalendarDate) => monthNames[month - 1].slice(0, 3);
  const start = [
    from.day,
    from.month !== to.month && short(from),
    from.year !== to.year && from.year,
  ];
  return `${start.filter(Boolean).join(" ")} to ${to.day} ${short(to)} ${to.year}`;
}

/** A date's day of the week, such as "Mon". */
export function weekdayName(date: CalendarDate): string {
  return weekdayNames[weekdayOf(date)];
}

/** A date in little room, such as "Mon 8". */
export function formatDateShort(date: CalendarDate): string {
  return `${weekdayName(date)} ${date.day}`;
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

// Making a formatter is slow, and a month of times needs 186 of them.
const clocks = new Map<string, Intl.DateTimeFormat>();

function clockIn(timeZone: string): Intl.DateTimeFormat {
  let clock = clocks.get(timeZone);
  if (clock == null) {
    clock = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    clocks.set(timeZone, clock);
  }
  return clock;
}

/** A moment on a time zone's clock, such as "16:05" or "4:05 pm". */
export function formatTime(
  moment: Date,
  timeZone: string,
  uses24HourClock: boolean,
): string {
  const text = clockIn(timeZone).format(moment);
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
