import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Localization from "expo-localization";
import { AppState, Platform } from "react-native";

import { PrayerTimesDay } from "@/components/prayer-times-day";
import type { Location } from "@/prayer-times/calculate";
import { defaultPrayerTimeSettings } from "@/prayer-times/settings";

jest.mock("expo-router", () => ({ Link: () => null }));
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

async function showAt(
  moment: string,
  location = london,
  settings = defaultPrayerTimeSettings,
) {
  jest.useFakeTimers({ now: new Date(moment) });
  await render(<PrayerTimesDay location={location} settings={settings} />);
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
