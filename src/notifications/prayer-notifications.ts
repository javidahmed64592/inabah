import {
  calculatePrayerTimes,
  dateInTimeZone,
  type Location,
} from "@/prayer-times/calculate";
import { addDays, formatTime } from "@/prayer-times/dates";
import { timeLabels } from "@/prayer-times/labels";
import type { PrayerName } from "@/prayer-times/now";
import type { PrayerTimeSettings } from "@/prayer-times/settings";

/** The prayers there can be a notification for, in order. */
export const prayerNames = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const satisfies readonly PrayerName[];

/** Whether a value read from storage is a list of prayers, each once. */
export function isPrayerList(value: unknown): value is PrayerName[] {
  return (
    Array.isArray(value) &&
    value.every((name) => prayerNames.includes(name)) &&
    new Set(value).size === value.length
  );
}

/** The prayers with one turned on or off, in the order of the day. */
export function withPrayer(
  prayers: readonly PrayerName[],
  name: PrayerName,
  on: boolean,
): PrayerName[] {
  return prayerNames.filter((known) =>
    known === name ? on : prayers.includes(known),
  );
}

/** Which prayers have a notification, such as "off" or "Fajr, Isha". */
export function describePrayers(prayers: readonly PrayerName[]): string {
  if (prayers.length === 0) return "off";
  if (prayers.length === prayerNames.length) return "every prayer";
  return prayers.map((name) => timeLabels[name]).join(", ");
}

/** What the id of every prayer notification starts with. */
export const PRAYER_ID_PREFIX = "prayer-";

export type PlannedNotification = {
  /** The same for the same prayer on the same date, so a new plan replaces it. */
  id: string;
  title: string;
  body: string;
  time: Date;
};

type Plan = {
  prayers: readonly PrayerName[];
  location: Location | null;
  settings: PrayerTimeSettings;
  now: Date;
  /** How many days to plan for, from now. */
  days: number;
  uses24HourClock: boolean;
};

/** The notifications for the coming days, for the prayers turned on. */
export function planPrayerNotifications({
  prayers,
  location,
  settings,
  now,
  days,
  uses24HourClock,
}: Plan): PlannedNotification[] {
  if (location == null || prayers.length === 0) return [];
  const { timeZone } = location;
  const today = dateInTimeZone(now, timeZone);
  const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // From the day before, since its Isha can be after midnight.
  return Array.from({ length: days + 2 }, (_, index) => {
    const date = addDays(today, index - 1);
    const times = calculatePrayerTimes(location, date, settings);
    return prayers.flatMap((name) => {
      const time = times[name];
      if (time == null || time <= now || time > end) return [];
      const label = timeLabels[name];
      return {
        id: `${PRAYER_ID_PREFIX}${date.year}-${date.month}-${date.day}-${name}`,
        title: `Time for ${label}`,
        // True however late the phone shows it.
        body: `${label} began at ${formatTime(time, timeZone, uses24HourClock)}.`,
        time,
      };
    });
  }).flat();
}
