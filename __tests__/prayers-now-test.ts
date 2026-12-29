import type { Location } from "@/prayer-times/calculate";
import {
  addDays,
  formatDate,
  formatTime,
  formatTimeLeft,
} from "@/prayer-times/dates";
import { prayersNow } from "@/prayer-times/now";
import { defaultPrayerTimeSettings } from "@/prayer-times/settings";

// The University of London's timetable for 10 June 2026 has Asr (Hanafi) at
// 18:36; see prayer-times-test.ts, which compares the times themselves.
const london: Location = {
  latitude: 51.5074,
  longitude: -0.1278,
  timeZone: "Europe/London",
};
const tromso: Location = {
  latitude: 69.6492,
  longitude: 18.9553,
  timeZone: "Europe/Oslo",
};

/** Current and next, with the day of the month whose times they are. */
function at(
  moment: string,
  location = london,
  settings?: typeof defaultPrayerTimeSettings,
) {
  const { today, current, next } = prayersNow(
    location,
    new Date(moment),
    settings,
  );
  const show = (prayer: typeof current) =>
    prayer && `${prayer.name} ${prayer.date.day}`;
  return { today: today.day, current: show(current), next: show(next) };
}

describe("prayersNow", () => {
  // London, 29 December 2026: the clock is the same as UTC.
  test.each([
    ["after midnight, before Fajr", "00:30", "isha 28", "fajr 29"],
    ["after Fajr", "07:00", "fajr 29", "dhuhr 29"],
    ["after sunrise", "09:00", null, "dhuhr 29"],
    ["after Dhuhr", "12:30", "dhuhr 29", "asr 29"],
    ["after Asr", "15:00", "asr 29", "maghrib 29"],
    ["after Maghrib", "16:30", "maghrib 29", "isha 29"],
    ["after Isha", "23:59", "isha 29", "fajr 30"],
  ])("%s", (_, time, current, next) => {
    expect(at(`2026-12-29T${time}:00Z`)).toEqual({ today: 29, current, next });
  });

  test("a prayer becomes the current one at its exact time", () => {
    const { next } = prayersNow(london, new Date("2026-12-29T15:00:00Z"));
    const maghrib = next!.time;

    expect(at(new Date(maghrib.getTime() - 1).toISOString()).current).toBe(
      "asr 29",
    );
    expect(at(maghrib.toISOString())).toMatchObject({
      current: "maghrib 29",
      next: "isha 29",
    });
  });

  test("today is the date at the location", () => {
    const auckland: Location = {
      latitude: -36.85,
      longitude: 174.76,
      timeZone: "Pacific/Auckland",
    };
    expect(at("2026-12-29T15:00:00Z", auckland).today).toBe(30);
  });

  test("an Isha after midnight is still the day before's", () => {
    const settings = {
      ...defaultPrayerTimeSettings,
      highLatitudeRule: "middleOfTheNight" as const,
    };
    // Isha for 21 June is at 01:02 on the 22nd, in British Summer Time.
    expect(at("2026-06-21T23:30:00Z", london, settings)).toMatchObject({
      today: 22,
      next: "isha 21",
    });
  });

  test("skips times that don't happen, inside the polar circle", () => {
    expect(() => at("2026-12-21T10:00:00Z", tromso)).not.toThrow();
    expect(() => at("2026-06-21T10:00:00Z", tromso)).not.toThrow();
  });
});

describe("dates and times in words", () => {
  test("moves between dates across months, years and leap days", () => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(addDays({ year: 2028, month: 3, day: 1 }, -1)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
  });

  test("dates have the day of the week", () => {
    expect(formatDate({ year: 2026, month: 12, day: 29 })).toBe(
      "Tuesday, 29 December 2026",
    );
  });

  test.each([
    ["2026-12-29T00:05:00Z", "00:05", "12:05 am"],
    ["2026-12-29T09:30:00Z", "09:30", "9:30 am"],
    ["2026-12-29T12:00:00Z", "12:00", "12:00 pm"],
    ["2026-06-29T20:15:00Z", "21:15", "9:15 pm"],
  ])("%s on both clocks in London", (moment, on24, on12) => {
    expect(formatTime(new Date(moment), "Europe/London", true)).toBe(on24);
    expect(formatTime(new Date(moment), "Europe/London", false)).toBe(on12);
  });

  test.each([
    [0, "0 minutes"],
    [1, "1 minute"],
    [59.5, "1 hour"],
    [61, "1 hour 1 minute"],
    [125, "2 hours 5 minutes"],
  ])("%s minutes left", (minutes, text) => {
    const now = new Date("2026-12-29T12:00:00Z");
    const until = new Date(now.getTime() + minutes * 60_000);
    expect(formatTimeLeft(now, until)).toBe(text);
  });
});
