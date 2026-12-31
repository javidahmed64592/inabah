import { requestExactAlarmPermissionsAsync } from "expo-notifications";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";
import { Alert, AppState, Platform } from "react-native";

import type { SavedLocation } from "@/location/saved-location";
import { defaultSavedPrayerTimeSettings } from "@/prayer-times/saved-settings";
import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { getSettings, setSetting } from "@/storage/settings";

import { openNodeDb } from "../test-utils/node-db";
import { phoneNotifications } from "../test-utils/phone-notifications";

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

const phone = phoneNotifications();
let db: Db;

beforeEach(async () => {
  Object.assign(phone, {
    allowed: false,
    answer: true,
    onTime: true,
    tapped: undefined,
  });
  phone.waiting.clear();
  db = openNodeDb();
  await migrate(db);
  await setSetting(db, "location", london);
  mockDatabase = db;
});

afterEach(() => jest.restoreAllMocks());

const open = (initialUrl = "/notifications") =>
  renderRouter("./src/app", { initialUrl });
const prayer = (name: string) => screen.getByRole("switch", { name });
const saved = async () => (await getSettings(db)).prayerNotifications;
/** The prayers with a notification waiting. */
const waiting = () =>
  [...new Set([...phone.waiting.keys()].map((id) => id.split("-")[4]))].sort();
const refusal = /^Your phone doesn't let Inabah show notifications/;

/** Leaves the app and opens it again. */
async function reopen() {
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(async () => {
    listeners.forEach(([, listener]) => listener("active"));
  });
}

describe("prayer notifications", () => {
  test("are off until turned on, one prayer at a time", async () => {
    await open();
    for (const name of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) {
      expect(prayer(name)).not.toBeChecked();
    }
    expect(phone.waiting.size).toBe(0);
    expect(phone.allowed).toBe(false);

    await fireEvent.press(prayer("Isha"));
    await fireEvent.press(prayer("Fajr"));
    expect(prayer("Fajr")).toBeChecked();
    expect(await saved()).toEqual(["fajr", "isha"]);
    await waitFor(() => expect(waiting()).toEqual(["fajr", "isha"]));

    await fireEvent.press(prayer("Isha"));
    expect(prayer("Isha")).not.toBeChecked();
    await waitFor(() => expect(waiting()).toEqual(["fajr"]));
  });

  test("stay off if the phone refuses, and says where to allow them", async () => {
    phone.answer = false;
    await open();
    await fireEvent.press(prayer("Fajr"));

    expect(screen.getByRole("alert")).toHaveTextContent(refusal);
    expect(prayer("Fajr")).not.toBeChecked();
    expect(await saved()).toEqual([]);
    expect(
      screen.getByRole("button", { name: "Open the phone's settings" }),
    ).toBeEnabled();
  });

  test("notice when the phone's settings change", async () => {
    jest.spyOn(AppState, "addEventListener");
    await setSetting(db, "prayerNotifications", ["fajr"]);
    await open();
    expect(await screen.findByText(refusal)).toBeOnTheScreen();

    phone.allowed = true;
    await reopen();
    expect(screen.queryByText(refusal)).not.toBeOnTheScreen();
  });

  test("need a location first", async () => {
    await setSetting(db, "location", null);
    await open();
    expect(prayer("Fajr")).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "Choose a location" }),
    ).toBeOnTheScreen();
  });

  test("say so if a choice can't be saved, and keep the old one", async () => {
    mockDatabase = {
      ...db,
      run: () => Promise.reject(new Error("disk full")),
    };
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await open();
    await fireEvent.press(prayer("Fajr"));

    expect(alert).toHaveBeenCalledWith("Setting not saved", expect.anything());
    expect(prayer("Fajr")).not.toBeChecked();
  });

  test("are set again when the times change, or the app is reopened", async () => {
    jest.spyOn(AppState, "addEventListener");
    await setSetting(db, "prayerNotifications", ["asr"]);
    await open("/calculation");
    await waitFor(() => expect(waiting()).toEqual(["asr"]));
    const times = () =>
      [...phone.waiting.values()].map(
        ({ trigger }) => (trigger as { date: Date }).date,
      );
    const hanafi = times();

    await fireEvent.press(screen.getByRole("radio", { name: /^Shafi/ }));
    await waitFor(() =>
      expect(times()[0].getTime()).toBeLessThan(hanafi[0].getTime()),
    );

    phone.waiting.clear();
    await reopen();
    await waitFor(() => expect(waiting()).toEqual(["asr"]));
  });

  test("are listed on Prayer Times, which a tapped one opens", async () => {
    phone.tapped = "prayer-2027-1-10-asr";
    await setSetting(db, "prayerNotifications", ["asr"]);
    await setSetting(db, "prayerTimes", defaultSavedPrayerTimeSettings);
    await open("/settings");

    await waitFor(() => expect(screen).toHavePathname("/prayer-times"));
    expect(
      screen.getByRole("link", {
        name: "Prayer notifications: Asr",
        hidden: true,
      }),
    ).toBeOnTheScreen();
    expect(phone.tapped).toBeUndefined();
  });
});

describe("arriving on time, on Android", () => {
  beforeEach(() => jest.replaceProperty(Platform, "OS", "android"));

  test("asks for exact times when Android doesn't allow them", async () => {
    phone.onTime = false;
    await open();
    await fireEvent.press(
      await screen.findByRole("button", { name: "Allow exact times" }),
    );
    expect(requestExactAlarmPermissionsAsync).toHaveBeenCalled();
  });

  test("says so when they are allowed", async () => {
    await open();
    expect(
      await screen.findByRole("button", { name: "Exact times are allowed" }),
    ).toBeDisabled();
  });
});
