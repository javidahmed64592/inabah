import * as Location from "expo-location";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";
import { AccessibilityInfo, AppState, Linking, Platform } from "react-native";

import { TURN_DURATION } from "@/components/qibla-dial";
import type { SavedLocation } from "@/location/saved-location";
import { WAIT_IN_MS } from "@/qibla/use-compass";
import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { setSetting } from "@/storage/settings";

import { openNodeDb } from "../test-utils/node-db";

let mockDatabase: Db;
jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => mockDatabase,
}));
// Native tabs keep every tab focused in tests, so say which one is showing.
let mockFocused = true;
jest.mock("expo-router", () => ({
  ...jest.requireActual("expo-router"),
  useIsFocused: () => mockFocused,
}));
jest.mock("expo-location", () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  watchHeadingAsync: jest.fn(),
}));

const phone = jest.mocked(Location);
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

const permission = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain }) as Location.LocationPermissionResponse;

let sendHeading: Location.LocationHeadingCallback;
let removed: jest.Mock;
let appStateListeners: Set<(state: string) => void>;
let announce: jest.SpyInstance;

function setPlatform(os: "android" | "ios", version: number) {
  jest.replaceProperty(Platform, "OS", os as "ios");
  Object.defineProperty(Platform, "Version", {
    configurable: true,
    get: () => version,
  });
}

beforeEach(async () => {
  mockDatabase = openNodeDb();
  await migrate(mockDatabase);
  await setSetting(mockDatabase, "location", london);
  mockFocused = true;
  removed = jest.fn();
  phone.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
  phone.requestForegroundPermissionsAsync.mockResolvedValue(permission(true));
  phone.watchHeadingAsync.mockReset().mockImplementation(async (callback) => {
    sendHeading = callback;
    return { remove: removed };
  });
  appStateListeners = new Set();
  jest.spyOn(AppState, "addEventListener").mockImplementation(((
    _: string,
    listener: (state: string) => void,
  ) => {
    appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) };
  }) as never);
  announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  // Already a mock, so restoring it doesn't clear earlier tests' calls.
  announce.mockClear();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const advance = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

async function openQibla() {
  await renderRouter("./src/app", { initialUrl: "/qibla" });
  await advance(0);
}

async function face(trueHeading: number, magHeading = 0, accuracy = 3) {
  await act(async () => sendHeading({ trueHeading, magHeading, accuracy }));
  await advance(TURN_DURATION + 50);
}

const reopen = () =>
  act(async () => {
    appStateListeners.forEach((listener) => listener("active"));
    await jest.advanceTimersByTimeAsync(0);
  });

const shown = (text: string | RegExp) =>
  screen.queryByText(text, { hidden: true });

describe("the Qibla screen", () => {
  test("asks for a location first, without starting the compass", async () => {
    await setSetting(mockDatabase, "location", null);
    await openQibla();
    expect(shown(/direction of the Kaaba depends on where/)).toBeOnTheScreen();
    expect(phone.watchHeadingAsync).not.toHaveBeenCalled();
  });

  test("follows the phone until it faces the Qibla", async () => {
    await openQibla();
    expect(shown("The Qibla is 119° clockwise from north")).toBeOnTheScreen();
    expect(shown("Starting the compass…")).toBeOnTheScreen();

    await face(0);
    expect(shown("Turn right 119°")).toBeOnTheScreen();
    await face(200);
    expect(shown("Turn left 81°")).toBeOnTheScreen();
    expect(announce).not.toHaveBeenCalled();

    await face(118);
    expect(shown("Facing the Qibla")).toBeOnTheScreen();
    await face(120);
    expect(announce).toHaveBeenCalledTimes(1);

    await face(90);
    expect(shown("Turn right 29°")).toBeOnTheScreen();
  });

  test("uses true north, including just below 0 as Android can give", async () => {
    await openQibla();
    await face(-8, 2);
    expect(shown("Turn right 127°")).toBeOnTheScreen();
  });
});

describe("a poor compass reading", () => {
  test.each([0, 1])("is warned about at accuracy %i", async (accuracy) => {
    await openQibla();
    await face(0, 0, accuracy);
    expect(shown("Turn right 119°")).toBeOnTheScreen();
    expect(shown(/figure of eight/)).toBeOnTheScreen();
    expect(
      screen.getByTestId("figure-of-eight", { hidden: true }),
    ).toBeOnTheScreen();
    expect(announce.mock.calls).toEqual([
      [expect.stringMatching(/figure of eight/)],
    ]);

    await face(119, 0, accuracy);
    expect(shown("Roughly facing the Qibla")).toBeOnTheScreen();
    expect(shown("Facing the Qibla")).toBeNull();

    await face(119, 0, 2);
    expect(shown("Facing the Qibla")).toBeOnTheScreen();
    expect(shown(/figure of eight/)).toBeNull();
    expect(
      screen.queryByTestId("figure-of-eight", { hidden: true }),
    ).toBeNull();
    expect(announce).toHaveBeenLastCalledWith("Facing the Qibla");
  });

  test.each([2, 3])("isn't mentioned at accuracy %i", async (accuracy) => {
    await openQibla();
    await face(0, 0, accuracy);
    expect(shown(/figure of eight/)).toBeNull();
    expect(shown(/Hold your phone flat/)).toBeOnTheScreen();
  });
});

test("says when a place is too close to the Kaaba to be sure", async () => {
  await openQibla();
  expect(shown(/close to the Kaaba/)).toBeNull();
  await screen.unmount();

  const makkah = { ...london, latitude: 21.43, longitude: 39.83 };
  await setSetting(mockDatabase, "location", makkah);
  await openQibla();
  expect(shown(/close to the Kaaba/)).toBeOnTheScreen();
});

describe("stopping the compass", () => {
  test("when the screen closes", async () => {
    await openQibla();
    expect(removed).not.toHaveBeenCalled();
    await screen.unmount();
    expect(removed).toHaveBeenCalledTimes(1);
    expect(appStateListeners.size).toBe(0);
  });

  test("when it closes before the compass has started", async () => {
    let started = (_: Location.LocationSubscription) => {};
    phone.watchHeadingAsync.mockReturnValue(
      new Promise((resolve) => (started = resolve)),
    );
    await openQibla();
    await screen.unmount();
    await act(async () => started({ remove: removed }));
    expect(removed).toHaveBeenCalledTimes(1);
  });

  test("it isn't started while another tab is showing", async () => {
    mockFocused = false;
    await openQibla();
    expect(phone.watchHeadingAsync).not.toHaveBeenCalled();
  });
});

describe("without a compass reading", () => {
  const fromNorth = "From north, turn right 119°";

  test("asks for permission only when tapped", async () => {
    phone.getForegroundPermissionsAsync.mockResolvedValue(permission(false));
    await openQibla();
    expect(shown(fromNorth)).toBeOnTheScreen();
    expect(screen.queryByTestId("phone-pointer", { hidden: true })).toBeNull();
    expect(phone.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(phone.watchHeadingAsync).not.toHaveBeenCalled();

    phone.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
    await fireEvent.press(shown("Use the compass")!);
    await advance(0);
    await face(119);
    expect(shown("Facing the Qibla")).toBeOnTheScreen();
  });

  test("links to the phone's settings, and notices the change", async () => {
    phone.getForegroundPermissionsAsync.mockResolvedValue(
      permission(false, false),
    );
    const open = jest.spyOn(Linking, "openSettings").mockResolvedValue();
    await openQibla();
    await fireEvent.press(shown("Open settings")!);
    expect(open).toHaveBeenCalled();

    phone.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
    await reopen();
    await face(0);
    expect(shown("Turn right 119°")).toBeOnTheScreen();
  });

  test("a phone with no compass still gets the direction", async () => {
    await openQibla();
    await advance(WAIT_IN_MS);
    expect(shown(fromNorth)).toBeOnTheScreen();
    expect(shown(/no reading from a compass/)).toBeOnTheScreen();

    // A late reading, such as once the phone is turned, still counts.
    await face(0);
    expect(shown("Turn right 119°")).toBeOnTheScreen();
  });

  test("never uses magnetic north in place of true north", async () => {
    await openQibla();
    await face(-1, 119);
    expect(shown("Starting the compass…")).toBeOnTheScreen();
    await advance(WAIT_IN_MS);
    expect(shown(fromNorth)).toBeOnTheScreen();
    expect(shown(/Check that location is turned on/)).toBeOnTheScreen();
  });

  test("carries on if the compass fails to start", async () => {
    phone.watchHeadingAsync.mockRejectedValue(new Error("failed"));
    await openQibla();
    expect(shown(fromNorth)).toBeOnTheScreen();
  });

  test.each([
    [30, 0],
    [31, 1],
  ])("Android API %i starts the compass %i times", async (version, times) => {
    setPlatform("android", version);
    await openQibla();
    expect(phone.watchHeadingAsync).toHaveBeenCalledTimes(times);
    expect(shown(/needs Android 12/) != null).toBe(times === 0);
  });
});
