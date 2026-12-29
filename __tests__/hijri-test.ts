import type { CalendarDate } from "@/prayer-times/calculate";
import { addDays } from "@/prayer-times/dates";
import {
  formatHijri,
  formatHijriMonths,
  isRamadan,
  ramadanStart,
  toHijri,
} from "@/prayer-times/hijri";
import { firstHijriYear, hijriMonthLengths } from "@/prayer-times/hijri-months";

function on(isoDate: string): CalendarDate {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

const hijri = (isoDate: string) => {
  const date = toHijri(on(isoDate), 0);
  return date && formatHijri(date);
};

describe("Hijri dates", () => {
  // The Umm al-Qura calendar for 1448 AH, from Makkah Live:
  // https://makkahlive.net/en/tools/islamic-calendar
  test.each([
    ["2026-06-16", "1 Muharram 1448"],
    ["2026-07-15", "1 Safar 1448"],
    ["2026-08-14", "1 Rabi al-Awwal 1448"],
    ["2026-09-12", "1 Rabi al-Thani 1448"],
    ["2026-10-12", "1 Jumada al-Ula 1448"],
    ["2026-11-11", "1 Jumada al-Akhirah 1448"],
    ["2026-12-10", "1 Rajab 1448"],
    ["2027-01-09", "1 Shaban 1448"],
    ["2027-02-07", "30 Shaban 1448"],
    ["2027-02-08", "1 Ramadan 1448"],
    ["2027-03-08", "29 Ramadan 1448"],
    ["2027-03-09", "1 Shawwal 1448"],
    ["2027-04-08", "1 Dhu al-Qadah 1448"],
    ["2027-05-07", "1 Dhu al-Hijjah 1448"],
    ["2027-05-16", "10 Dhu al-Hijjah 1448"],
  ])("%s is %s", (date, expected) => {
    expect(hijri(date)).toBe(expected);
  });

  // A second source: the calendar built into Node, which has the published
  // dates up to 1450 AH.
  test("agree with Unicode's calendar from 1420 to 1450", () => {
    const format = new Intl.DateTimeFormat(
      "en-GB-u-ca-islamic-umalqura-nu-latn",
      { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" },
    );
    const last = Date.UTC(2029, 4, 13);
    let date = on("1999-04-17");
    for (;;) {
      const time = Date.UTC(date.year, date.month - 1, date.day);
      if (time > last) break;
      const [day, month, year] = format.format(time).match(/\d+/g)!.map(Number);
      expect(toHijri(date, 0)).toEqual({ year, month, day });
      date = addDays(date, 1);
    }
  });

  test("cover whole years, and nothing outside them", () => {
    expect(firstHijriYear + hijriMonthLengths.length - 1).toBe(1500);
    for (const lengths of hijriMonthLengths) {
      expect(lengths).toMatch(/^[01]{12}$/);
    }
    expect(hijri("1999-04-16")).toBeNull();
    expect(hijri("1999-04-17")).toBe("1 Muharram 1420");
    expect(hijri("2077-11-16")).toMatch(/ Dhu al-Hijjah 1500$/);
    expect(hijri("2077-11-17")).toBeNull();
  });

  test("move with the adjustment", () => {
    expect(isRamadan(toHijri(on("2027-02-08"), 0))).toBe(true);
    expect(isRamadan(toHijri(on("2027-02-08"), 1))).toBe(false);
    expect(toHijri(on("2027-02-09"), 1)).toEqual({
      year: 1448,
      month: 9,
      day: 1,
    });
    expect(isRamadan(toHijri(on("2027-02-07"), 0))).toBe(false);
    expect(isRamadan(toHijri(on("2027-02-07"), -1))).toBe(true);
  });
});

test("Ramadan is this one until it is over, then the next", () => {
  expect(ramadanStart(on("2026-12-29"), 0)).toEqual(on("2027-02-08"));
  expect(ramadanStart(on("2026-12-29"), -2)).toEqual(on("2027-02-06"));
  expect(ramadanStart(on("2027-03-08"), 0)).toEqual(on("2027-02-08"));
  expect(ramadanStart(on("2027-03-09"), 0)).toEqual(on("2028-01-28"));
  expect(ramadanStart(on("2077-11-10"), 0)).toBeNull();
});

test("the months of a range, in words", () => {
  const months = (from: string, to: string) =>
    formatHijriMonths(toHijri(on(from), 0)!, toHijri(on(to), 0)!);
  expect(months("2027-02-08", "2027-02-14")).toBe("Ramadan 1448");
  expect(months("2027-02-01", "2027-02-28")).toBe("Shaban to Ramadan 1448");
  expect(months("2026-06-01", "2026-06-30")).toBe(
    "Dhu al-Hijjah 1447 to Muharram 1448",
  );
});
