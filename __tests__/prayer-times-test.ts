/** @jest-environment ./test-utils/time-zone-environment.js */
import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type DayTimes,
  type Location,
} from "@/prayer-times/calculate";
import { suggestedMethod } from "@/prayer-times/saved-settings";
import {
  asrOptions,
  calculationMethods,
  defaultPrayerTimeSettings,
  highLatitudeRules,
  timeNames,
  type PrayerTimeSettings,
} from "@/prayer-times/settings";

// Set by test-utils/time-zone-environment.js.
declare function setPhoneTimeZone(timeZone: string): void;

const singapore: Location = {
  latitude: 1.3521,
  longitude: 103.8198,
  timeZone: "Asia/Singapore",
};
const london: Location = {
  latitude: 51.5074,
  longitude: -0.1278,
  timeZone: "Europe/London",
};
const oxford: Location = {
  latitude: 51.752,
  longitude: -1.2577,
  timeZone: "Europe/London",
};
const makkah: Location = {
  latitude: 21.4225,
  longitude: 39.8262,
  timeZone: "Asia/Riyadh",
};
const tromso: Location = {
  latitude: 69.6492,
  longitude: 18.9553,
  timeZone: "Europe/Oslo",
};

function on(isoDate: string): CalendarDate {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

function calculate(
  location: Location,
  isoDate: string,
  settings: Partial<PrayerTimeSettings> = {},
): DayTimes {
  return calculatePrayerTimes(location, on(isoDate), {
    ...defaultPrayerTimeSettings,
    ...settings,
  });
}

/** Each time as a 24-hour clock at the location shows it, such as "05:44". */
function clocks(times: DayTimes, { timeZone }: Location) {
  return timeNames.map(
    (name) =>
      times[name]?.toLocaleTimeString("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
      }) ?? null,
  );
}

function toMinutes(clock: string): number {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Checks times against a timetable, which may round a minute differently. */
function expectWithinAMinute(
  times: DayTimes,
  location: Location,
  expected: Partial<Record<keyof DayTimes, string>>,
) {
  const actual = clocks(times, location);
  for (const [name, clock] of Object.entries(expected)) {
    const got = actual[timeNames.indexOf(name as keyof DayTimes)];
    const difference = Math.abs(toMinutes(got ?? "") - toMinutes(clock));
    if (!(difference <= 1)) {
      throw new Error(`${name} is ${got}, but the timetable says ${clock}.`);
    }
  }
}

beforeEach(() => setPhoneTimeZone("UTC"));

describe("published timetables", () => {
  // Islamic Religious Council of Singapore (MUIS), 2019:
  // https://muis.gov.sg/-/media/Files/Corporate-Site/Prayer-Timetable-2019.pdf
  test.each([
    ["2019-01-01", "05:44", "07:08", "13:10", "16:34", "19:10", "20:25"],
    ["2019-01-15", "05:51", "07:13", "13:16", "16:39", "19:16", "20:30"],
    ["2019-04-01", "05:48", "07:05", "13:10", "16:16", "19:13", "20:22"],
    ["2019-06-15", "05:36", "07:00", "13:07", "16:32", "19:12", "20:27"],
    ["2019-10-01", "05:35", "06:52", "12:56", "16:03", "18:58", "20:07"],
    ["2019-12-31", "05:43", "07:07", "13:09", "16:33", "19:10", "20:25"],
  ])("Singapore, %s", (date, fajr, sunrise, dhuhr, asr, maghrib, isha) => {
    const times = calculate(singapore, date, {
      method: "Singapore",
      asr: "standard",
    });

    expectWithinAMinute(times, singapore, {
      fajr,
      sunrise,
      dhuhr,
      asr,
      maghrib,
      isha,
    });
  });

  // City St George's, University of London, June 2026, which lists both Asr
  // times. It doesn't name its method, so Fajr and Isha aren't compared.
  // https://studenthub.citystgeorges.ac.uk/__data/assets/pdf_file/0007/980917/June-2026-Prayer-Timetable-4272-.pdf
  test.each([
    ["2026-06-01", "17:18", "18:32"],
    ["2026-06-10", "17:22", "18:36"],
    ["2026-06-21", "17:25", "18:40"],
    ["2026-06-30", "17:27", "18:41"],
  ])("both Asr times in London, %s", (date, standard, hanafi) => {
    expectWithinAMinute(calculate(london, date, { asr: "standard" }), london, {
      asr: standard,
    });
    expectWithinAMinute(calculate(london, date, { asr: "hanafi" }), london, {
      asr: hanafi,
    });
  });

  // The same timetable with the method suggested for the UK. Its Fajr is a few
  // minutes earlier than the method's and its Isha differs too, so they aren't
  // compared; docs/maintenance_guide.md lists the differences.
  test.each([
    ["2026-06-01", "13:04", "18:32", "21:11"],
    ["2026-06-10", "13:05", "18:36", "21:20"],
    ["2026-06-21", "13:08", "18:40", "21:25"],
    ["2026-06-30", "13:09", "18:41", "21:24"],
  ])("London, %s", (date, dhuhr, asr, maghrib) => {
    const times = calculate(london, date, { method: suggestedMethod("GB") });

    expectWithinAMinute(times, london, { dhuhr, asr, maghrib });
  });

  // Oxford Centre for Islamic Studies, January 2026. It doesn't name its
  // method, but its Fajr and Isha are the Moonsighting Committee's.
  // https://www.oxcis.ac.uk/sites/default/files/inline-files/January_3.pdf
  test.each([
    ["2026-01-01", "06:31", "08:12", "14:19", "17:42"],
    ["2026-01-10", "06:29", "08:09", "14:30", "17:51"],
    ["2026-01-20", "06:21", "08:00", "14:44", "18:04"],
    ["2026-01-31", "06:08", "07:46", "15:03", "18:21"],
  ])("Oxford, %s", (date, fajr, sunrise, asr, isha) => {
    const times = calculate(oxford, date, { method: "MoonsightingCommittee" });

    expectWithinAMinute(times, oxford, { fajr, sunrise, asr, isha });
  });
});

describe("settings", () => {
  test("default to the Hanafi Asr", () => {
    const date = on("2026-06-21");

    expect(calculatePrayerTimes(london, date)).toEqual(
      calculate(london, "2026-06-21", { asr: "hanafi" }),
    );
    expect(calculatePrayerTimes(london, date).asr).not.toEqual(
      calculate(london, "2026-06-21", { asr: "standard" }).asr,
    );
  });

  test("the Asr option changes only Asr", () => {
    const { asr: hanafi, ...others } = calculate(makkah, "2026-03-01");
    const { asr: standard, ...sameOthers } = calculate(makkah, "2026-03-01", {
      asr: "standard",
    });

    expect(hanafi!.getTime()).toBeGreaterThan(standard!.getTime());
    expect(others).toEqual(sameOthers);
  });

  test.each(calculationMethods)(
    "%s gives the day's times in order",
    (method) => {
      const times = calculate(makkah, "2026-03-01", { method });
      const moments = timeNames.map((name) => times[name]!.getTime());

      expect(moments).toEqual([...moments].sort((a, b) => a - b));
      expect(new Set(moments).size).toBe(timeNames.length);
    },
  );

  test("methods differ in Fajr and Isha", () => {
    const at = (method: PrayerTimeSettings["method"]) =>
      calculate(makkah, "2026-03-01", { method });
    const [league, america, ummAlQura] = [
      at("MuslimWorldLeague"),
      at("NorthAmerica"),
      at("UmmAlQura"),
    ];

    // 18 degrees below the horizon comes before 15 in the morning, and 17
    // comes after 15 in the evening.
    expect(league.fajr!.getTime()).toBeLessThan(america.fajr!.getTime());
    expect(league.isha!.getTime()).toBeGreaterThan(america.isha!.getTime());
    // Umm al-Qura's Isha is a fixed 90 minutes after Maghrib.
    expect(ummAlQura.isha!.getTime() - ummAlQura.maghrib!.getTime()).toBe(
      90 * 60_000,
    );
  });

  test("adjustments move only their own times, by minutes", () => {
    const before = calculate(makkah, "2026-03-01", { method: "Dubai" });
    const after = calculate(makkah, "2026-03-01", {
      method: "Dubai",
      adjustments: { fajr: -3, sunrise: 1, isha: 10 },
    });

    const moved = timeNames.map(
      (name) => (after[name]!.getTime() - before[name]!.getTime()) / 60_000,
    );
    expect(moved).toEqual([-3, 1, 0, 0, 0, 10]);
  });

  test("adjustments don't carry over to the next calculation", () => {
    const before = calculate(makkah, "2026-03-01");
    calculate(makkah, "2026-03-01", { adjustments: { fajr: 30 } });

    expect(calculate(makkah, "2026-03-01")).toEqual(before);
  });
});

describe("high latitudes", () => {
  // In London in June the sun never gets 17 degrees below the horizon, so
  // Fajr and Isha come from the rule.
  test("each rule limits Fajr and Isha on a summer date", () => {
    const fajrAndIsha = highLatitudeRules.map((highLatitudeRule) => {
      const times = calculate(london, "2026-06-21", { highLatitudeRule });
      const [fajr, , , , , isha] = clocks(times, london);
      return [highLatitudeRule, fajr, isha];
    });

    expect(fajrAndIsha).toEqual([
      ["automatic", "03:40", "22:25"],
      ["middleOfTheNight", "01:02", "01:02"],
      ["seventhOfTheNight", "03:40", "22:25"],
      ["twilightAngle", "02:31", "23:27"],
    ]);
  });

  test("Isha after midnight is on the next date", () => {
    const { isha } = calculate(london, "2026-06-21", {
      highLatitudeRule: "middleOfTheNight",
    });

    expect(dateInTimeZone(isha!, london.timeZone)).toEqual(on("2026-06-22"));
  });

  test("the automatic rule is the same distance from the equator either way", () => {
    const ushuaia: Location = {
      latitude: -54.8019,
      longitude: -68.303,
      timeZone: "America/Argentina/Ushuaia",
    };

    expect(calculate(ushuaia, "2026-12-21")).toEqual(
      calculate(ushuaia, "2026-12-21", {
        highLatitudeRule: "seventhOfTheNight",
      }),
    );
    expect(calculate(makkah, "2026-06-21")).toEqual(
      calculate(makkah, "2026-06-21", { highLatitudeRule: "middleOfTheNight" }),
    );
  });

  test("times that don't happen are null when the sun doesn't set", () => {
    const times = calculate(tromso, "2026-06-21");

    expect(times).toMatchObject({
      fajr: null,
      sunrise: null,
      maghrib: null,
      isha: null,
    });
    expect(times.dhuhr).not.toBeNull();
    expect(times.asr).not.toBeNull();
  });

  test.each([
    ["north", tromso, "2026-12-21"],
    [
      "south",
      {
        latitude: -77.8419,
        longitude: 166.6863,
        timeZone: "Antarctica/McMurdo",
      },
      "2026-06-21",
    ],
  ])("there is no Asr when the sun doesn't rise (%s)", (_, place, date) => {
    const times = calculate(place, date);

    expect(times).toMatchObject({ sunrise: null, asr: null, maghrib: null });
    expect(times.dhuhr).not.toBeNull();
  });
});

describe("time zones", () => {
  test("clocks going forward and back move the times by an hour", () => {
    const dhuhr = (date: string) =>
      clocks(calculate(london, date), london)[timeNames.indexOf("dhuhr")];

    // British Summer Time in 2027: 28 March to 31 October.
    expect(dhuhr("2027-03-27")).toBe("12:07");
    expect(dhuhr("2027-03-28")).toBe("13:07");
    expect(dhuhr("2027-10-30")).toBe("12:45");
    expect(dhuhr("2027-10-31")).toBe("11:45");
  });

  test.each([
    "Pacific/Kiritimati",
    "Pacific/Pago_Pago",
    "America/Los_Angeles",
    "Asia/Karachi",
    // Its clocks went forward at midnight on 8 September 2024.
    "America/Santiago",
  ])("the phone being in %s makes no difference", (phoneTimeZone) => {
    const dates = ["2024-09-08", "2026-06-21", "2027-03-28", "2026-12-31"];
    const calculateAll = () =>
      [singapore, london, makkah].flatMap((location) =>
        dates.map((date) => calculate(location, date)),
      );
    const inUtc = calculateAll();

    setPhoneTimeZone(phoneTimeZone);

    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
      phoneTimeZone,
    );
    expect(new Date(2026, 5, 21).getTime()).not.toBe(Date.UTC(2026, 5, 21));
    expect(calculateAll()).toEqual(inUtc);
  });

  // Samoa and Kiribati keep the date of the other side of the date line, and
  // Fiji is on both sides of it.
  test.each([
    ["Apia", -13.8333, -171.7667, "Pacific/Apia"],
    ["Kiritimati", 1.8721, -157.4278, "Pacific/Kiritimati"],
    ["Pago Pago", -14.2756, -170.702, "Pacific/Pago_Pago"],
    ["Taveuni, west", -16.8, 179.99, "Pacific/Fiji"],
    ["Taveuni, east", -16.8, -179.99, "Pacific/Fiji"],
    ["Auckland", -36.8485, 174.7633, "Pacific/Auckland"],
  ])(
    "times are on the date asked for in %s",
    (_, latitude, longitude, timeZone) => {
      for (const date of ["2026-02-11", "2026-11-03", "2026-12-31"]) {
        const times = calculate({ latitude, longitude, timeZone }, date);

        for (const name of timeNames) {
          expect(dateInTimeZone(times[name]!, timeZone)).toEqual(on(date));
        }
      }
    },
  );
});

test("uses no network", () => {
  const fetchSpy = jest.spyOn(globalThis, "fetch");

  for (const method of calculationMethods) {
    for (const asr of asrOptions) {
      calculate(london, "2026-06-21", { method, asr });
    }
  }

  expect(fetchSpy).not.toHaveBeenCalled();
});

describe("mistakes in what is asked for", () => {
  test.each([
    [91, 0],
    [0, -181],
    [NaN, 0],
  ])("coordinates %d, %d throw", (latitude, longitude) => {
    expect(() =>
      calculate({ latitude, longitude, timeZone: "UTC" }, "2026-01-01"),
    ).toThrow("out of range");
  });

  test("a date that doesn't exist throws", () => {
    expect(() => calculate(london, "2026-02-29")).toThrow("isn't a date");
  });

  test("an unknown time zone throws", () => {
    expect(() =>
      calculate({ ...london, timeZone: "Europe/Nowhere" }, "2026-01-01"),
    ).toThrow(RangeError);
  });
});
