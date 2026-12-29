import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type Location,
} from "./calculate";
import { addDays } from "./dates";
import { timeNames, type PrayerTimeSettings, type TimeName } from "./settings";

export type PrayerName = Exclude<TimeName, "sunrise">;

/** A prayer, and the date whose times it is one of. */
export type PrayerOnDate = { name: PrayerName; date: CalendarDate; time: Date };

export type PrayersNow = {
  /** The date at the location, which may not be the phone's. */
  today: CalendarDate;
  /** The prayer whose time it is. Null from sunrise until Dhuhr. */
  current: PrayerOnDate | null;
  /** The next prayer. Null only where the sun doesn't rise or set. */
  next: PrayerOnDate | null;
};

/**
 * Which prayer's time it is, and which is next. After midnight, Isha can be
 * the day before's; after Isha, the next prayer is the day after's Fajr.
 */
export function prayersNow(
  location: Location,
  now: Date,
  settings?: PrayerTimeSettings,
): PrayersNow {
  const today = dateInTimeZone(now, location.timeZone);
  const times = [-1, 0, 1].flatMap((days) => {
    const date = addDays(today, days);
    const day = calculatePrayerTimes(location, date, settings);
    return timeNames.flatMap((name) => {
      const time = day[name];
      return time == null ? [] : [{ name, date, time }];
    });
  });
  times.sort((a, b) => a.time.getTime() - b.time.getTime());

  const started = times.filter(({ time }) => time <= now);
  const last = started[started.length - 1];
  const next = times.find(({ name, time }) => time > now && name !== "sunrise");
  return {
    today,
    current: last && isPrayer(last) ? last : null,
    next: next && isPrayer(next) ? next : null,
  };
}

function isPrayer(time: {
  name: TimeName;
  date: CalendarDate;
  time: Date;
}): time is PrayerOnDate {
  return time.name !== "sunrise";
}
