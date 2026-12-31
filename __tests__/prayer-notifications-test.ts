/**
 * @jest-environment ./test-utils/time-zone-environment.js
 */
import {
  describePrayers,
  isPrayerList,
  planPrayerNotifications,
  prayerNames,
  withPrayer,
} from "@/notifications/prayer-notifications";
import {
  DAYS_AHEAD,
  replacePrayerNotifications,
} from "@/notifications/phone-notifications";
import { calculatePrayerTimes } from "@/prayer-times/calculate";
import { defaultPrayerTimeSettings } from "@/prayer-times/settings";

import { phoneNotifications } from "../test-utils/phone-notifications";

declare function setPhoneTimeZone(timeZone: string | undefined): void;

const london = { latitude: 51.51, longitude: -0.13, timeZone: "Europe/London" };
const now = new Date("2027-01-10T12:00:00Z");

const plan = (
  changes: Partial<Parameters<typeof planPrayerNotifications>[0]> = {},
) =>
  planPrayerNotifications({
    prayers: prayerNames,
    location: london,
    settings: defaultPrayerTimeSettings,
    now,
    days: 10,
    uses24HourClock: true,
    ...changes,
  });

describe("planning prayer notifications", () => {
  test("has one for each prayer of the coming days, at its time", () => {
    const planned = plan();

    expect(planned).toHaveLength(50);
    expect(new Set(planned.map(({ id }) => id)).size).toBe(50);
    planned.forEach(({ time }) => {
      expect(time.getTime()).toBeGreaterThan(now.getTime());
      expect(time.getTime()).toBeLessThanOrEqual(
        now.getTime() + 10 * 24 * 60 * 60 * 1000,
      );
    });
    const asr = calculatePrayerTimes(london, {
      year: 2027,
      month: 1,
      day: 10,
    }).asr;
    expect(planned.find(({ id }) => id === "prayer-2027-1-10-asr")).toEqual({
      id: "prayer-2027-1-10-asr",
      title: "Time for Asr",
      body: expect.stringMatching(/^Asr began at 14:\d\d\.$/),
      time: asr,
    });
  });

  test("leaves out prayers that are off, and never has sunrise", () => {
    const planned = plan({ prayers: ["fajr", "isha"] });
    expect(planned).toHaveLength(20);
    expect(planned.every(({ id }) => /-(fajr|isha)$/.test(id))).toBe(true);
  });

  test("has none without a location or a prayer turned on", () => {
    expect(plan({ location: null })).toEqual([]);
    expect(plan({ prayers: [] })).toEqual([]);
  });

  test("includes last night's Isha when it is still to come after midnight", () => {
    // Isha in a London June is after midnight by this rule.
    const settings = {
      ...defaultPrayerTimeSettings,
      highLatitudeRule: "middleOfTheNight" as const,
    };
    const isha = calculatePrayerTimes(
      london,
      { year: 2027, month: 6, day: 20 },
      settings,
    ).isha!;
    expect(isha.toISOString()).toMatch(/^2027-06-20T23|^2027-06-21T00/);
    const justAfterMidnight = new Date("2027-06-20T23:00:30Z");
    expect(plan({ settings, now: justAfterMidnight })[0]).toMatchObject({
      id: "prayer-2027-6-20-isha",
      time: isha,
    });
  });

  test("leaves out times that don't happen, inside the polar circles", () => {
    const tromso = {
      latitude: 69.65,
      longitude: 18.96,
      timeZone: "Europe/Oslo",
    };
    const planned = plan({
      location: tromso,
      now: new Date("2027-06-20T12:00:00Z"),
    });
    expect(planned.some(({ id }) => id.endsWith("dhuhr"))).toBe(true);
    expect(planned.some(({ id }) => id.endsWith("maghrib"))).toBe(false);
  });

  test("shows the location's time, in the phone's 12- or 24-hour style", () => {
    const [first] = plan({ prayers: ["asr"], uses24HourClock: false });
    expect(first.body).toMatch(/^Asr began at 2:\d\d pm\.$/);
  });

  test("the phone's time zone makes no difference", () => {
    const planned = plan();
    try {
      setPhoneTimeZone("Pacific/Auckland");
      expect(plan()).toEqual(planned);
    } finally {
      setPhoneTimeZone(undefined);
    }
  });
});

describe("giving the phone the plan", () => {
  const phone = phoneNotifications();
  const soon = (ids: string[]) =>
    ids.map((id, index) => ({
      id,
      title: id,
      body: id,
      time: new Date(Date.now() + (index + 1) * 60_000),
    }));

  beforeEach(() => phone.waiting.clear());

  test("replaces what was planned before, and leaves other kinds alone", async () => {
    phone.waiting.set("other", { identifier: "other" } as never);
    await replacePrayerNotifications(soon(["prayer-a", "prayer-b"]));
    await replacePrayerNotifications(soon(["prayer-b", "prayer-c"]));

    expect([...phone.waiting.keys()].sort()).toEqual([
      "other",
      "prayer-b",
      "prayer-c",
    ]);

    await replacePrayerNotifications([]);
    expect([...phone.waiting.keys()]).toEqual(["other"]);
  });

  test("a newer plan takes over from one still being set", async () => {
    await Promise.all([
      replacePrayerNotifications(soon(["prayer-a", "prayer-b"])),
      replacePrayerNotifications(soon(["prayer-c"])),
    ]);
    expect([...phone.waiting.keys()]).toEqual(["prayer-c"]);
  });

  test("sets the time and channel, and skips a time already past", async () => {
    const [next] = soon(["prayer-next"]);
    await replacePrayerNotifications([
      { ...next, id: "prayer-past", time: new Date(Date.now() - 1) },
      next,
    ]);
    expect([...phone.waiting.values()]).toEqual([
      {
        identifier: "prayer-next",
        content: { title: "prayer-next", body: "prayer-next" },
        trigger: { type: "date", date: next.time, channelId: "prayer-times" },
      },
    ]);
  });

  // The tests run as iOS, which keeps only 64 waiting.
  test("fits in what iOS keeps", () => {
    expect(plan({ days: DAYS_AHEAD }).length).toBeLessThan(64);
  });
});

describe("the prayers turned on", () => {
  test("stay in the order of the day, each once", () => {
    expect(withPrayer(["isha"], "fajr", true)).toEqual(["fajr", "isha"]);
    expect(withPrayer(["fajr", "isha"], "fajr", true)).toEqual([
      "fajr",
      "isha",
    ]);
    expect(withPrayer(["fajr", "isha"], "fajr", false)).toEqual(["isha"]);
  });

  test("are described in a few words", () => {
    expect(describePrayers([])).toBe("off");
    expect(describePrayers(["fajr", "isha"])).toBe("Fajr, Isha");
    expect(describePrayers(prayerNames)).toBe("every prayer");
  });

  test("are only prayers this version knows", () => {
    expect(isPrayerList(["fajr", "asr"])).toBe(true);
    expect(isPrayerList([])).toBe(true);
    for (const wrong of [["sunrise"], ["fajr", "fajr"], "fajr", null]) {
      expect(isPrayerList(wrong)).toBe(false);
    }
  });
});
