import type { SavedLocation } from "@/location/saved-location";
import type { SavedPrayerTimeSettings } from "@/prayer-times/saved-settings";
import { countFasts, getFasts, setFast } from "@/storage/fasts";
import { getKnownLines, setLineKnown } from "@/storage/known-lines";
import { migrate } from "@/storage/migrations";
import { defaultSettings, getSettings, setSetting } from "@/storage/settings";

import { makeTempDir, openNodeDb } from "../test-utils/node-db";

async function newDb() {
  const db = openNodeDb();
  await migrate(db);
  return db;
}

describe("settings", () => {
  test("are their defaults until saved", async () => {
    const db = await newDb();

    expect(await getSettings(db)).toEqual(defaultSettings);
    expect(defaultSettings).toEqual({
      school: "hanafi",
      theme: "system",
      location: null,
      prayerTimes: {
        method: "suggested",
        asr: "hanafi",
        highLatitudeRule: "automatic",
        adjustments: {},
      },
      prayerNotifications: [],
      hijriShift: 0,
      earlierFasts: 0,
      practicePrayer: "fajr",
      practiceStep: null,
      practicePace: "slow",
      practiceHelp: "all",
    });
  });

  test("keep what is saved", async () => {
    const db = await newDb();

    await setSetting(db, "theme", "dark");
    await setSetting(db, "theme", "light");

    expect(await getSettings(db)).toEqual({
      ...defaultSettings,
      theme: "light",
    });
  });

  test("ignore values and keys this version doesn't know", async () => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?), (?, ?)", [
      "theme",
      '"sepia"',
      "font",
      '"large"',
    ]);

    expect(await getSettings(db)).toEqual(defaultSettings);
  });

  test("ignore a value that isn't valid JSON", async () => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?)", [
      "theme",
      "dark",
    ]);

    expect((await getSettings(db)).theme).toBe("system");
  });

  test("refuse to save a value the setting can't take", async () => {
    const db = await newDb();

    await expect(
      // @ts-expect-error: not a value of the theme setting
      setSetting(db, "theme", "sepia"),
    ).rejects.toThrow(/isn't a value of the theme setting/);
    expect((await getSettings(db)).theme).toBe("system");
  });
});

describe("the prayer time settings", () => {
  const chosen: SavedPrayerTimeSettings = {
    method: "Karachi",
    asr: "standard",
    highLatitudeRule: "twilightAngle",
    adjustments: { fajr: -3, isha: 30 },
  };

  test("can be saved and changed", async () => {
    const db = await newDb();
    await setSetting(db, "prayerTimes", chosen);
    expect((await getSettings(db)).prayerTimes).toEqual(chosen);
  });

  test.each([
    ["a method this version doesn't have", { ...chosen, method: "Mars" }],
    ["no Asr option", { ...chosen, asr: undefined }],
    ["an unknown rule", { ...chosen, highLatitudeRule: "none" }],
    ["no adjustments", { ...chosen, adjustments: null }],
    ["an unknown time", { ...chosen, adjustments: { lunch: 1 } }],
    ["part of a minute", { ...chosen, adjustments: { fajr: 1.5 } }],
    ["too many minutes", { ...chosen, adjustments: { fajr: 61 } }],
    ["nothing", null],
  ])("are the defaults if what is saved has %s", async (_, value) => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?)", [
      "prayerTimes",
      JSON.stringify(value),
    ]);
    expect((await getSettings(db)).prayerTimes).toEqual(
      defaultSettings.prayerTimes,
    );
  });
});

test("the Hijri adjustment is saved, within two days", async () => {
  const db = await newDb();
  await setSetting(db, "hijriShift", -1);
  expect((await getSettings(db)).hijriShift).toBe(-1);
  await expect(
    // @ts-expect-error: more than the setting can take
    setSetting(db, "hijriShift", 3),
  ).rejects.toThrow(/isn't a value of the hijriShift setting/);
});

test("the number of earlier fasts is a whole number, not below 0", async () => {
  const db = await newDb();
  await setSetting(db, "earlierFasts", 12);
  for (const value of [-1, 1.5, NaN, 100000]) {
    await expect(setSetting(db, "earlierFasts", value)).rejects.toThrow(
      /isn't a value of the earlierFasts setting/,
    );
  }
  expect((await getSettings(db)).earlierFasts).toBe(12);
});

describe("fasts", () => {
  const first = { year: 2027, month: 2, day: 8 };
  const second = { year: 2027, month: 2, day: 9 };
  const later = { year: 2027, month: 4, day: 5 };

  test("can be recorded, changed and cleared", async () => {
    const db = await newDb();
    await setFast(db, first, "fasted");
    await setFast(db, second, "fasted");
    await setFast(db, second, "toMakeUp");
    expect(await getFasts(db)).toEqual(
      new Map([
        ["2027-02-08", "fasted"],
        ["2027-02-09", "toMakeUp"],
      ]),
    );

    await setFast(db, first, null);
    await setFast(db, later, null);
    expect(await getFasts(db)).toEqual(new Map([["2027-02-09", "toMakeUp"]]));
  });

  test("leave out a kind this version doesn't know", async () => {
    const db = await newDb();
    await db.run("INSERT INTO fasts (date, kind) VALUES (?, ?)", [
      "2027-02-08",
      "other",
    ]);
    expect(await getFasts(db)).toEqual(new Map());
  });

  test("to make up are counted down, never below 0", async () => {
    const db = await newDb();
    await setFast(db, first, "toMakeUp");
    await setFast(db, second, "fasted");
    expect(countFasts(await getFasts(db), 0).left).toBe(1);
    expect(countFasts(await getFasts(db), 4).left).toBe(5);

    await setFast(db, later, "madeUp");
    expect(countFasts(await getFasts(db), 4)).toEqual({
      toMakeUp: 1,
      madeUp: 1,
      left: 4,
    });

    await setFast(db, first, null);
    expect(countFasts(await getFasts(db), 0).left).toBe(0);
  });
});

describe("the location setting", () => {
  const leeds: SavedLocation = {
    source: "city",
    latitude: 53.8,
    longitude: -1.55,
    timeZone: "Europe/London",
    city: "Leeds",
    region: "England",
    countryCode: "GB",
    country: "United Kingdom",
  };

  test("can be saved, changed and cleared", async () => {
    const db = await newDb();
    await setSetting(db, "location", leeds);
    expect((await getSettings(db)).location).toEqual(leeds);

    const nowhere = { ...leeds, city: null, region: null, country: null };
    await setSetting(db, "location", nowhere);
    expect((await getSettings(db)).location).toEqual(nowhere);

    await setSetting(db, "location", null);
    expect((await getSettings(db)).location).toBeNull();
  });

  test.each([
    ["coordinates out of range", { ...leeds, latitude: 91 }],
    ["no coordinates", { ...leeds, longitude: undefined }],
    [
      "a time zone the phone doesn't know",
      { ...leeds, timeZone: "Mars/Olympus" },
    ],
    ["an unknown source", { ...leeds, source: "guess" }],
    ["just a name", "Leeds"],
  ])("ignores a saved one with %s", async (_, value) => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?)", [
      "location",
      JSON.stringify(value),
    ]);
    expect((await getSettings(db)).location).toBeNull();
  });

  test("an error saving one doesn't say where it is", async () => {
    const db = await newDb();
    const error = await setSetting(db, "location", {
      ...leeds,
      timeZone: "Mars/Olympus",
    }).catch((e: Error) => e);
    expect(String(error)).toMatch(/isn't a value of the location setting/);
    expect(String(error)).not.toMatch(/Leeds|53\.8|Mars/);
  });
});

describe("known lines", () => {
  test("can be ticked and unticked", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", true);
    await setLineKnown(db, "fatihah-2", true);
    await setLineKnown(db, "fatihah-1", false);

    expect(await getKnownLines(db)).toEqual(new Set(["fatihah-2"]));
  });

  test("ticking a line twice keeps it once", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", true);
    await setLineKnown(db, "fatihah-1", true);

    expect(await getKnownLines(db)).toEqual(new Set(["fatihah-1"]));
  });

  test("unticking a line that isn't ticked changes nothing", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", false);

    expect(await getKnownLines(db)).toEqual(new Set());
  });
});

test("saved data is still there when the database is opened again", async () => {
  const dir = makeTempDir();
  try {
    const first = openNodeDb(dir.path("inabah.db"));
    await migrate(first);
    await setSetting(first, "theme", "dark");
    await setLineKnown(first, "tashahhud-1", true);
    first.close();

    const second = openNodeDb(dir.path("inabah.db"));
    await migrate(second);
    expect((await getSettings(second)).theme).toBe("dark");
    expect(await getKnownLines(second)).toEqual(new Set(["tashahhud-1"]));
    second.close();
  } finally {
    dir.remove();
  }
});
