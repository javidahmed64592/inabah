import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";
import { Linking } from "react-native";

import {
  findPhoneLocation,
  type PhoneLocationResult,
} from "@/location/phone-location";
import type { SavedLocation } from "@/location/saved-location";
import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { getSettings, setSetting } from "@/storage/settings";

import { openNodeDb } from "../test-utils/node-db";

let mockDatabase: Db;
jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => mockDatabase,
}));
jest.mock("@/location/phone-location", () => ({
  findPhoneLocation: jest.fn(),
}));

const findPhone = jest.mocked(findPhoneLocation);
const nearLeeds: SavedLocation = {
  source: "phone",
  latitude: 53.8,
  longitude: -1.55,
  timeZone: "Europe/London",
  city: "Leeds",
  region: "England",
  countryCode: "GB",
  country: "United Kingdom",
};

let db: Db;
beforeEach(async () => {
  db = openNodeDb();
  await migrate(db);
  mockDatabase = db;
  findPhone.mockReset();
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function openLocation() {
  await renderRouter("./src/app", { initialUrl: "/location" });
  // The app opens its database before it shows a screen.
  await screen.findByLabelText("City");
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });

async function savedLocation() {
  return (await getSettings(db)).location;
}

async function pickLeeds() {
  await fireEvent.changeText(screen.getByLabelText("City"), "leeds");
  await fireEvent.press(button(/^Leeds.*England, United Kingdom/));
}

describe("choosing a location", () => {
  // Every tab's screen is there at once: Prayer Times' link comes first.
  test.each([
    ["/prayer-times", 0],
    ["/settings", 1],
  ])("%s links to it", async (url, index) => {
    await renderRouter("./src/app", { initialUrl: url });
    const links = await screen.findAllByText("Choose a location", {
      hidden: true,
    });
    expect(links).toHaveLength(2);
    await fireEvent.press(links[index]);
    expect(screen).toHavePathname("/location");
  });

  test("a city can be searched for and picked", async () => {
    await openLocation();
    await pickLeeds();

    expect(await savedLocation()).toMatchObject({
      source: "city",
      city: "Leeds",
      countryCode: "GB",
      timeZone: "Europe/London",
    });
    expect(screen).toHavePathname("/prayer-times");
    expect(
      screen.getAllByText("Leeds, United Kingdom", { hidden: true }),
    ).not.toHaveLength(0);
    expect(findPhone).not.toHaveBeenCalled();
  });

  test("the phone's location can be used", async () => {
    findPhone.mockResolvedValue({ status: "found", location: nearLeeds });
    await openLocation();
    await fireEvent.press(button("Use my location"));

    expect(await savedLocation()).toEqual(nearLeeds);
    expect(
      screen.getAllByText("Near Leeds, United Kingdom", { hidden: true }),
    ).not.toHaveLength(0);
  });

  test("refusing permission still leaves the city search", async () => {
    findPhone.mockResolvedValue({ status: "refused", canAskAgain: true });
    await openLocation();
    await fireEvent.press(button("Use my location"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      /doesn't have permission.*Search for your city/,
    );
    // It takes the introduction's place, so nothing below it moves.
    expect(screen.queryByText(/Prayer times depend/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Open settings" })).toBeNull();

    await pickLeeds();
    expect(await savedLocation()).toMatchObject({ city: "Leeds" });
  });

  test("offers the phone's settings once it can't ask again", async () => {
    const openSettings = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue();
    findPhone.mockResolvedValue({ status: "refused", canAskAgain: false });
    await openLocation();
    await fireEvent.press(button("Use my location"));
    await fireEvent.press(button("Open settings"));
    expect(openSettings).toHaveBeenCalled();
  });

  test.each([
    ["off", /turned off on your phone/],
    ["unavailable", /couldn't find where it is/],
  ] as const)("explains when location is %s", async (status, message) => {
    findPhone.mockResolvedValue({ status });
    await openLocation();
    await fireEvent.press(button("Use my location"));
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(button("Use my location")).toBeEnabled();
  });

  test("a city picked while the phone is looking is kept", async () => {
    let finish: (result: PhoneLocationResult) => void = () => {};
    findPhone.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await openLocation();
    await fireEvent.press(button("Use my location"));
    expect(button("Finding your location…")).toBeDisabled();

    await pickLeeds();
    await act(async () =>
      finish({ status: "found", location: { ...nearLeeds, city: "York" } }),
    );
    expect(await savedLocation()).toMatchObject({
      source: "city",
      city: "Leeds",
    });
  });

  test("says when nothing matches", async () => {
    await openLocation();
    await fireEvent.changeText(screen.getByLabelText("City"), "zzzzqx");
    expect(screen.getByText(/No cities found/)).toBeOnTheScreen();
  });

  test("says when the location can't be saved, and lets them try again", async () => {
    mockDatabase = { ...db, run: () => Promise.reject(new Error("disk full")) };
    await openLocation();
    await pickLeeds();
    expect(screen.getByRole("alert")).toHaveTextContent(/couldn't save/);
    expect(await savedLocation()).toBeNull();
    expect(screen).toHavePathname("/location");
  });

  test("a saved location is shown after a restart", async () => {
    await setSetting(db, "location", nearLeeds);
    await renderRouter("./src/app", { initialUrl: "/prayer-times" });
    expect(
      await screen.findAllByText("Near Leeds, United Kingdom", {
        hidden: true,
      }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByText("Change location", { hidden: true }),
    ).not.toHaveLength(0);
  });
});
