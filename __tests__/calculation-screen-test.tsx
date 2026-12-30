import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Alert } from "react-native";

import type { SavedLocation } from "@/location/saved-location";
import { defaultSavedPrayerTimeSettings } from "@/prayer-times/saved-settings";
import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { getSettings, setSetting } from "@/storage/settings";

import { openNodeDb } from "../test-utils/node-db";

let mockDatabase: Db;
jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => mockDatabase,
}));

const london: SavedLocation = {
  source: "city",
  latitude: 51.51,
  longitude: -0.13,
  timeZone: "Europe/London",
  city: "London",
  region: "England",
  countryCode: "GB",
  country: "United Kingdom",
};

let db: Db;

beforeEach(async () => {
  db = openNodeDb();
  await migrate(db);
  mockDatabase = db;
});

afterEach(() => jest.restoreAllMocks());

const open = (initialUrl = "/calculation") =>
  renderRouter("./src/app", { initialUrl });
const button = (name: string) => screen.getByRole("button", { name });
const choice = (name: RegExp) => screen.getByRole("radio", { name });
const saved = async () => (await getSettings(db)).prayerTimes;

/** The time shown at the top, in minutes since midnight. */
function preview(name: string): number {
  const label = screen.getAllByText(name)[0];
  const clock = label.parent!.children[1] as typeof label;
  const [, hours, minutes, half] = String(clock.children[0]).match(
    /^(\d+):(\d\d)(?: (am|pm))?$/,
  )!;
  const hour = half ? (Number(hours) % 12) + (half === "pm" ? 12 : 0) : hours;
  return Number(hour) * 60 + Number(minutes);
}

describe("choosing how prayer times are worked out", () => {
  test("suggests the method for the location's country", async () => {
    await setSetting(db, "location", london);
    await open();

    expect(choice(/Suggested for this location Moonsighting/)).toBeChecked();
    expect(choice(/^Hanafi/)).toBeChecked();
    expect(button("Go back to the suggested settings")).toBeDisabled();
  });

  test("changes today's times at once, and saves the choices", async () => {
    await setSetting(db, "location", london);
    await open();
    const [fajr, asr] = [preview("Fajr"), preview("Asr")];

    await fireEvent.press(choice(/^Shafi, Maliki and Hanbali/));
    expect(preview("Asr")).toBeLessThan(asr);

    await fireEvent.press(button("Fajr a minute later"));
    await fireEvent.press(button("Fajr a minute later"));
    expect(preview("Fajr")).toBe(fajr + 2);
    expect(screen.getByText("+2 min")).toBeOnTheScreen();

    await fireEvent.press(choice(/^Muslim World League/));
    expect(await saved()).toEqual({
      ...defaultSavedPrayerTimeSettings,
      method: "MuslimWorldLeague",
      asr: "standard",
      adjustments: { fajr: 2 },
    });

    await fireEvent.press(button("Go back to the suggested settings"));
    expect(await saved()).toEqual(defaultSavedPrayerTimeSettings);
    expect([preview("Fajr"), preview("Asr")]).toEqual([fajr, asr]);
  });

  test("stops at the most minutes a time can move", async () => {
    await setSetting(db, "prayerTimes", {
      ...defaultSavedPrayerTimeSettings,
      adjustments: { isha: 60 },
    });
    await open();

    expect(button("Isha a minute later")).toBeDisabled();
    expect(button("Isha a minute earlier")).toBeEnabled();
  });

  test("can be used before choosing a location", async () => {
    await open();
    expect(screen.getByText(/^Choose a location to see/)).toBeOnTheScreen();
    expect(
      choice(/Suggested for this location Muslim World League/),
    ).toBeChecked();
  });

  test("says so if a choice can't be saved, and keeps the old one", async () => {
    mockDatabase = {
      ...db,
      run: () => Promise.reject(new Error("disk full")),
    };
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await open();

    await fireEvent.press(choice(/^Muslim World League/));

    expect(alert).toHaveBeenCalledWith("Setting not saved", expect.anything());
    expect(choice(/^Suggested for this location Muslim/)).toBeChecked();
  });

  test("moves Hijri dates, showing when Ramadan would start", async () => {
    await open();
    expect(choice(/^As calculated Ramadan from /)).toBeChecked();

    await fireEvent.press(choice(/^1 day later Ramadan from /));

    expect(choice(/^1 day later/)).toBeChecked();
    expect((await getSettings(db)).hijriShift).toBe(1);
  });

  test("Prayer Times shows the chosen method", async () => {
    await setSetting(db, "location", london);
    await setSetting(db, "prayerTimes", {
      ...defaultSavedPrayerTimeSettings,
      method: "Karachi",
    });
    await open("/prayer-times");

    expect(
      screen.getByText(/^Method: University of Islamic Sciences, Karachi/, {
        hidden: true,
      }),
    ).toBeOnTheScreen();
  });
});
