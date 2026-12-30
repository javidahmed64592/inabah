import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Localization from "expo-localization";
import { AppState, Platform, StyleSheet } from "react-native";

import { PrayerTimesViews } from "@/components/prayer-times-views";
import type { Location } from "@/prayer-times/calculate";
import type { HijriShift } from "@/prayer-times/hijri";
import { defaultPrayerTimeSettings } from "@/prayer-times/settings";
import { migrate } from "@/storage/migrations";
import { SettingsProvider } from "@/storage/settings-provider";
import { StorageProvider } from "@/storage/storage-provider";

import { openNodeDb } from "../test-utils/node-db";

jest.mock("expo-router", () => ({ Link: () => null }));
jest.mock("@/storage/open", () => ({}));
jest.mock("expo-localization", () => ({ useCalendars: jest.fn() }));
jest.mock("@react-native-community/datetimepicker", () => ({
  __esModule: true,
  default: () => null,
  DateTimePickerAndroid: { open: jest.fn() },
}));

const london: Location = {
  latitude: 51.5074,
  longitude: -0.1278,
  timeZone: "Europe/London",
};
const svalbard: Location = {
  latitude: 78.22,
  longitude: 15.65,
  timeZone: "Arctic/Longyearbyen",
};

function set24HourClock(uses24hourClock: boolean) {
  jest
    .mocked(Localization.useCalendars)
    .mockReturnValue([{ uses24hourClock } as Localization.Calendar]);
}

beforeEach(() => {
  jest.replaceProperty(Platform, "OS", "android");
  set24HourClock(true);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function openDb() {
  const db = openNodeDb();
  await migrate(db);
  return db;
}

async function showAt(
  moment: string,
  location = london,
  settings = defaultPrayerTimeSettings,
  hijriShift: HijriShift = 0,
) {
  jest.useFakeTimers({ now: new Date(moment) });
  await render(
    <StorageProvider open={openDb}>
      <SettingsProvider>
        <PrayerTimesViews
          location={location}
          settings={settings}
          hijriShift={hijriShift}
        />
      </SettingsProvider>
    </StorageProvider>,
  );
}

/** The text of a row of the day's times, such as "Asr Now 14:12". */
function row(name: string): string {
  const label = screen.getAllByText(name).at(-1)!;
  const texts = label.parent!.queryAll(
    (element) => typeof element.children[0] === "string",
  );
  return texts.map((element) => element.children.join("")).join(" ");
}

const press = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));

describe("the prayer times of a day", () => {
  test("shows the next prayer, how long is left, and the day's times", async () => {
    await showAt("2026-12-29T15:00:00Z");

    expect(screen.getByText("Next prayer")).toBeOnTheScreen();
    expect(screen.getByText(/^Maghrib 1[56]:\d\d$/)).toBeOnTheScreen();
    expect(
      screen.getByText(/^in (\d+ hours? )?\d+ minutes?$/),
    ).toBeOnTheScreen();
    expect(screen.getByText("Tuesday, 29 December 2026")).toBeOnTheScreen();
    expect(row("Asr")).toMatch(/^Asr Now 14:\d\d$/);
    expect(row("Maghrib")).toMatch(/^Maghrib Next 1[56]:\d\d$/);
    expect(row("Fajr")).toMatch(/^Fajr 06:\d\d$/);
    expect(row("Sunrise")).toMatch(/^Sunrise 08:\d\d$/);
  });

  // The University of London's timetable for June 2026 gives this Asr.
  test("agrees with a London timetable", async () => {
    await showAt("2026-06-10T12:00:00Z");
    expect(row("Asr")).toMatch(/ 18:3[567]$/);
  });

  test("uses the chosen settings, for the next prayer too, and names them", async () => {
    await showAt("2026-06-10T17:00:00Z", london, {
      ...defaultPrayerTimeSettings,
      method: "MoonsightingCommittee",
      asr: "standard",
      adjustments: { maghrib: 10 },
    });
    // The timetable's 17:22 and 21:20, the second moved by 10 minutes.
    expect(row("Asr")).toMatch(/^Asr Now 17:2[123]$/);
    expect(row("Maghrib")).toMatch(/^Maghrib Next 21:(29|3[01])$/);
    expect(screen.getByText(/^Maghrib 21:(29|3[01])$/)).toBeOnTheScreen();
    expect(
      screen.getByText(
        /^Method: Moonsighting Committee. Asr: Shafi, Maliki and Hanbali./,
      ),
    ).toBeOnTheScreen();
  });

  test("follows the phone's 12-hour clock", async () => {
    set24HourClock(false);
    await showAt("2026-12-29T15:00:00Z");
    expect(row("Fajr")).toMatch(/^Fajr 6:\d\d am$/);
    expect(row("Asr")).toMatch(/^Asr Now 2:\d\d pm$/);
  });

  test("moves on to the next prayer at its time", async () => {
    await showAt("2026-12-29T15:00:00Z");
    const [, hour, minute] = row("Maghrib").match(/(\d\d):(\d\d)$/)!;
    const maghrib = Date.UTC(2026, 11, 29, Number(hour), Number(minute));

    await act(() => jest.advanceTimersByTimeAsync(maghrib - Date.now() - 1000));
    expect(row("Asr")).toMatch(/Now/);
    expect(screen.getByText("in 1 minute")).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(row("Asr")).not.toMatch(/Now/);
    expect(row("Maghrib")).toMatch(/Now/);
    expect(row("Isha")).toMatch(/Next/);
  });

  test("shows tomorrow's Fajr after Isha, then the new day at midnight", async () => {
    await showAt("2026-12-29T23:59:30Z");
    expect(screen.getByText(/^Tomorrow, in 6 hours/)).toBeOnTheScreen();
    expect(row("Isha")).toMatch(/Now/);
    expect(row("Fajr")).not.toMatch(/Next/);

    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(screen.getByText("Wednesday, 30 December 2026")).toBeOnTheScreen();
    expect(screen.getByText(/^in 6 hours/)).toBeOnTheScreen();
    expect(row("Fajr")).toMatch(/Next/);
    // Isha is still the prayer now, but the day before's.
    expect(row("Isha")).not.toMatch(/Now/);
  });

  test("catches up when the app is opened again", async () => {
    const listen = jest.spyOn(AppState, "addEventListener");
    await showAt("2026-12-29T15:00:00Z");
    jest.setSystemTime(new Date("2026-12-30T12:30:00Z"));
    await act(async () => listen.mock.calls.at(-1)![1]("active"));
    expect(screen.getByText("Wednesday, 30 December 2026")).toBeOnTheScreen();
    expect(row("Dhuhr")).toMatch(/Now/);
  });
});

describe("other days", () => {
  test("can be stepped through, and back to today", async () => {
    await showAt("2026-12-29T15:00:00Z");
    // "Today" keeps the button's place, so nothing moves when it appears.
    expect(screen.getByText("Today")).toBeOnTheScreen();
    expect(screen.queryByText("Back to today")).toBeNull();

    await press("Next day");
    expect(screen.queryByText("Today")).toBeNull();
    expect(screen.getByText("Wednesday, 30 December 2026")).toBeOnTheScreen();
    expect(row("Asr")).not.toMatch(/Now/);
    // The next prayer is still today's.
    expect(screen.getByText(/^Maghrib 1[56]:\d\d$/)).toBeOnTheScreen();

    await press("Back to today");
    expect(row("Asr")).toMatch(/Now/);

    await press("Previous day");
    await press("Previous day");
    expect(screen.getByText("Sunday, 27 December 2026")).toBeOnTheScreen();
    await press("Next day");
    await press("Next day");
    expect(screen.queryByText("Back to today")).toBeNull();
  });

  test("can be picked from the phone's calendar", async () => {
    await showAt("2026-12-29T15:00:00Z");
    await press("Tuesday, 29 December 2026");

    const { value, onValueChange } = jest.mocked(DateTimePickerAndroid.open)
      .mock.lastCall![0];
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([
      2026, 11, 29,
    ]);
    await act(async () =>
      onValueChange!({} as never, new Date(2027, 1, 8, 12)),
    );
    expect(screen.getByText("Monday, 8 February 2027")).toBeOnTheScreen();
  });

  test("keep the picked day after midnight", async () => {
    await showAt("2026-12-29T23:59:30Z");
    await press("Previous day");
    await act(() => jest.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText("Monday, 28 December 2026")).toBeOnTheScreen();
  });
});

test("explains times that can't be worked out", async () => {
  await showAt("2026-12-21T12:00:00Z", svalbard);
  expect(row("Sunrise")).toBe("Sunrise No time");
  expect(screen.getByText(/some times can't be worked out/)).toBeOnTheScreen();
});

describe("the week and month", () => {
  const choose = (name: string) =>
    fireEvent.press(screen.getByRole("radio", { name }));
  const day = (name: RegExp) => screen.getByRole("button", { name });
  const isShaded = (name: RegExp) =>
    StyleSheet.flatten(day(name).props.style).backgroundColor != null;

  test("a week shows each day's times and Hijri date", async () => {
    await showAt("2026-12-29T15:00:00Z");
    await choose("Week");

    expect(screen.getByText("28 Dec 2026 to 3 Jan 2027")).toBeOnTheScreen();
    expect(screen.getByText("Rajab 1448")).toBeOnTheScreen();
    expect(screen.getByText("This week")).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: /Fajr/ })).toHaveLength(7);
    expect(
      day(
        /^Today, Tuesday, 29 December 2026, 20 Rajab 1448, Fajr 06:\d\d, Sunrise 08:\d\d, Dhuhr 12:\d\d, Asr 14:\d\d, Maghrib 1[56]:\d\d, Isha 1[78]:\d\d$/,
      ),
    ).toBeOnTheScreen();

    await press("Next week");
    expect(screen.getByText("4 to 10 Jan 2027")).toBeOnTheScreen();
    await press("Back to this week");
    expect(screen.getByText("28 Dec 2026 to 3 Jan 2027")).toBeOnTheScreen();
  });

  test("a week starts on the phone's first day", async () => {
    jest
      .mocked(Localization.useCalendars)
      .mockReturnValue([{ firstWeekday: 1 } as Localization.Calendar]);
    await showAt("2026-12-29T15:00:00Z");
    await choose("Week");
    expect(screen.getByText("27 Dec 2026 to 2 Jan 2027")).toBeOnTheScreen();
  });

  test("tapping a day in the week shows it", async () => {
    await showAt("2027-02-08T12:00:00Z");
    await choose("Week");
    expect(isShaded(/ 8 February 2027, 1 Ramadan/)).toBe(true);
    await fireEvent.press(day(/ 10 February 2027.*Fajr/));

    expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
    expect(screen.getByText("Wednesday, 10 February 2027")).toBeOnTheScreen();
    expect(screen.getByText("3 Ramadan 1448")).toBeOnTheScreen();
    expect(row("Fajr")).toMatch(/^Fajr 05:\d\d$/);
  });

  test("a month is a calendar, with Ramadan 1448 shaded from 8 February", async () => {
    await showAt("2027-01-20T12:00:00Z");
    await choose("Month");
    expect(day(/^Today, Wednesday, 20 January 2027/)).toBeSelected();
    await press("Next month");

    expect(screen.getByText("February 2027")).toBeOnTheScreen();
    expect(screen.getByText("Shaban to Ramadan 1448")).toBeOnTheScreen();
    // Six weeks, whatever the month, so nothing below it moves.
    expect(screen.getAllByRole("button", { name: / 14\d\d$/ })).toHaveLength(
      42,
    );
    expect(isShaded(/ 7 February 2027, 30 Shaban/)).toBe(false);
    expect(isShaded(/ 8 February 2027, 1 Ramadan/)).toBe(true);
    expect(isShaded(/ 8 March 2027, 29 Ramadan/)).toBe(true);
    expect(isShaded(/ 9 March 2027, 1 Shawwal/)).toBe(false);
  });

  test("Ramadan moves with the adjustment", async () => {
    await showAt("2027-02-01T12:00:00Z", london, undefined, 1);
    await choose("Month");
    expect(isShaded(/ 8 February 2027/)).toBe(false);
    expect(isShaded(/ 9 February 2027, 1 Ramadan/)).toBe(true);
  });

  test("a date in the month shows its times, then its week", async () => {
    await showAt("2027-02-01T12:00:00Z");
    await choose("Month");
    await fireEvent.press(day(/ 17 February 2027/));

    expect(day(/ 17 February 2027/)).toBeSelected();
    expect(screen.getByText("Wednesday, 17 February 2027")).toBeOnTheScreen();
    expect(screen.getByText("10 Ramadan 1448")).toBeOnTheScreen();
    expect(row("Fajr")).toMatch(/^Fajr 05:\d\d$/);
    expect(screen.getByText("This month")).toBeOnTheScreen();

    await press("See the week: 15 to 21 Feb 2027");
    expect(screen.getByRole("radio", { name: "Week" })).toBeChecked();
    expect(screen.getByText("15 to 21 Feb 2027")).toBeOnTheScreen();
    expect(day(/ 17 February 2027.*Fajr/)).toBeOnTheScreen();

    await choose("Month");
    expect(day(/ 17 February 2027/)).toBeSelected();
  });

  test("a date of the next month opens that month", async () => {
    await showAt("2027-02-01T12:00:00Z");
    await choose("Month");
    await fireEvent.press(day(/ 3 March 2027/));
    expect(screen.getByText("March 2027")).toBeOnTheScreen();
    expect(day(/ 3 March 2027/)).toBeSelected();
  });

  test("the calendar picks the month to show", async () => {
    await showAt("2027-01-20T12:00:00Z");
    await choose("Month");
    await press("January 2027");
    const { onValueChange } = jest.mocked(DateTimePickerAndroid.open).mock
      .lastCall![0];
    await act(() => onValueChange!({} as never, new Date(2027, 7, 15, 12)));
    expect(screen.getByText("August 2027")).toBeOnTheScreen();
  });
});
