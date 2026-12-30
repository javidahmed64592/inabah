import type { CalendarDate } from "./calculate";
import {
  firstHijriDay,
  firstHijriYear,
  hijriMonthLengths,
} from "./hijri-months";

// The phone's own Hijri calendar isn't used: Hermes doesn't document one, and
// the usual one (ICU's) is a day out for many months after 1450 AH.

/** A date in the Hijri calendar. Months are 1 to 12. */
export type HijriDate = { year: number; month: number; day: number };

/**
 * How many days later than calculated the Hijri months start where someone
 * is, or earlier if negative.
 */
export type HijriShift = -2 | -1 | 0 | 1 | 2;

export const hijriShifts: readonly HijriShift[] = [-2, -1, 0, 1, 2];

const RAMADAN = 9;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const months = [
  { name: "Muharram", short: "Muh" },
  { name: "Safar", short: "Saf" },
  { name: "Rabi al-Awwal", short: "Rab I" },
  { name: "Rabi al-Thani", short: "Rab II" },
  { name: "Jumada al-Ula", short: "Jum I" },
  { name: "Jumada al-Akhirah", short: "Jum II" },
  { name: "Rajab", short: "Raj" },
  { name: "Shaban", short: "Sha" },
  { name: "Ramadan", short: "Ram" },
  { name: "Shawwal", short: "Shaw" },
  { name: "Dhu al-Qadah", short: "Qad" },
  { name: "Dhu al-Hijjah", short: "Hij" },
];

/** Every month's first day, in order, as a time in UTC, and the last's end. */
const monthStarts = [firstHijriDay];
for (const lengths of hijriMonthLengths) {
  for (const isLong of lengths) {
    const days = isLong === "1" ? 30 : 29;
    monthStarts.push(monthStarts.at(-1)! + days * DAY_IN_MS);
  }
}

/** The expected Hijri date, or null outside 1420 to 1500 AH (1999 to 2077). */
export function toHijri(
  { year, month, day }: CalendarDate,
  shift: HijriShift,
): HijriDate | null {
  const time = Date.UTC(year, month - 1, day - shift);
  if (time < monthStarts[0] || time >= monthStarts.at(-1)!) return null;
  // The last month that starts on or before the day. Dividing by the longest
  // month never goes past it.
  let index = Math.floor((time - firstHijriDay) / (30 * DAY_IN_MS));
  while (monthStarts[index + 1] <= time) index++;
  return {
    year: firstHijriYear + Math.floor(index / 12),
    month: (index % 12) + 1,
    day: Math.round((time - monthStarts[index]) / DAY_IN_MS) + 1,
  };
}

export function isRamadan(date: HijriDate | null): boolean {
  return date?.month === RAMADAN;
}

/** The first day of this Ramadan or, if it is over, the next. */
export function ramadanStart(
  today: CalendarDate,
  shift: HijriShift,
): CalendarDate | null {
  const hijri = toHijri(today, shift);
  if (hijri == null) return null;
  const year = hijri.month > RAMADAN ? hijri.year + 1 : hijri.year;
  const index = (year - firstHijriYear) * 12 + RAMADAN - 1;
  if (index >= monthStarts.length - 1) return null;
  const start = new Date(monthStarts[index] + shift * DAY_IN_MS);
  return {
    year: start.getUTCFullYear(),
    month: start.getUTCMonth() + 1,
    day: start.getUTCDate(),
  };
}

/** A date in words, such as "1 Ramadan 1448". */
export function formatHijri({ year, month, day }: HijriDate): string {
  return `${day} ${months[month - 1].name} ${year}`;
}

/** A date in little room, without its year, such as "1 Ram". */
export function formatHijriShort({ month, day }: HijriDate): string {
  return `${day} ${months[month - 1].short}`;
}

/** The months between two dates, such as "Shaban to Ramadan 1448". */
export function formatHijriMonths(from: HijriDate, to: HijriDate): string {
  const first = months[from.month - 1].name;
  const last = `${months[to.month - 1].name} ${to.year}`;
  if (from.year !== to.year) return `${first} ${from.year} to ${last}`;
  return from.month === to.month ? last : `${first} to ${last}`;
}
