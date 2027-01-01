import { fireEvent, render, screen } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Linking, Platform } from "react-native";

import { MosqueFinder } from "@/components/mosque-finder";
import { mosqueSearchUrl } from "@/components/mosque-search";
import type { SavedLocation } from "@/location/saved-location";
import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { setSetting } from "@/storage/settings";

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

afterEach(() => {
  jest.restoreAllMocks();
});

const press = () =>
  fireEvent.press(screen.getByRole("button", { name: "Find a mosque nearby" }));

test.each([
  ["android", "geo:0,0?q=mosque"],
  ["ios", "https://maps.apple.com/?q=mosque"],
])("on %s it opens the maps app with a search", async (os, url) => {
  expect(mosqueSearchUrl(os)).toBe(url);

  jest.replaceProperty(Platform, "OS", os as "ios");
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
  // Already a mock, so restoring it doesn't clear earlier tests' calls.
  open.mockClear();
  await render(<MosqueFinder />);
  await press();
  expect(open.mock.calls).toEqual([[url]]);
  expect(screen.queryByRole("alert")).toBeNull();
});

test.each([
  ["android", /Install one, such as Google Maps/],
  ["ios", /Install one, such as Apple Maps/],
])(
  "on %s it says what to do when no maps app opens, until one does",
  async (os, advice) => {
    jest.replaceProperty(Platform, "OS", os as "ios");
    const open = jest
      .spyOn(Linking, "openURL")
      .mockRejectedValueOnce(new Error("Could not open URL"));
    await render(<MosqueFinder />);
    await press();
    expect(await screen.findByText(advice)).toBeOnTheScreen();
    expect(screen.queryByText(/Opens your maps app/)).toBeNull();

    open.mockResolvedValueOnce();
    await press();
    expect(await screen.findByText(/Opens your maps app/)).toBeOnTheScreen();
    expect(screen.queryByText(advice)).toBeNull();
  },
);

test.each([
  ["without a location", null],
  ["with a location", london],
])("Prayer Times has one button %s", async (_, location) => {
  mockDatabase = openNodeDb();
  await migrate(mockDatabase);
  await setSetting(mockDatabase, "location", location);
  await renderRouter("./src/app", { initialUrl: "/prayer-times" });
  expect(
    await screen.findAllByText("Find a mosque nearby", { hidden: true }),
  ).toHaveLength(1);
});
