import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";
import { Alert, StyleSheet } from "react-native";

import type { SavedLocation } from "@/location/saved-location";
import type { Db } from "@/storage/db";
import { getFasts, setFast } from "@/storage/fasts";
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
  // The tenth day of Ramadan 1448, by the calculated dates.
  jest.useFakeTimers({ now: new Date("2027-02-17T12:00:00Z") });
  db = openNodeDb();
  await migrate(db);
  await setSetting(db, "location", london);
  mockDatabase = db;
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function openMonth() {
  await renderRouter("./src/app", { initialUrl: "/prayer-times" });
  await fireEvent.press(screen.getByRole("radio", { name: "Month" }));
}

const day = (name: RegExp) => screen.getByRole("button", { name });
const choice = (name: string) => screen.getByRole("radio", { name });
const fastChoices = () =>
  screen
    .getAllByRole("radio")
    .map((radio) => radio.queryAll((e) => typeof e.children[0] === "string"))
    .map((texts) => texts[0].children.join(""))
    .slice(3);
const link = (left: number) =>
  screen.getByRole("link", { name: `Fasts to make up: ${left}` });
const saved = async () => Object.fromEntries(await getFasts(db));

describe("recording fasts in the month", () => {
  test("a fast can be recorded, changed and cleared", async () => {
    await openMonth();
    expect(fastChoices()).toEqual(["Not set", "Fasted", "To make up"]);
    expect(choice("Not set")).toBeChecked();

    await fireEvent.press(choice("Fasted"));
    expect(choice("Fasted")).toBeChecked();
    expect(day(/ 17 February 2027, 10 Ramadan 1448, Fasted$/)).toBeSelected();
    expect(await saved()).toEqual({ "2027-02-17": "fasted" });
    expect(link(0)).toBeOnTheScreen();

    await fireEvent.press(choice("To make up"));
    expect(day(/ 17 February 2027.*, To make up$/)).toBeOnTheScreen();
    expect(link(1)).toBeOnTheScreen();

    await fireEvent.press(choice("Not set"));
    expect(day(/ 17 February 2027, 10 Ramadan 1448$/)).toBeOnTheScreen();
    expect(await saved()).toEqual({});
    expect(link(0)).toBeOnTheScreen();
  });

  test("a make-up fast outside Ramadan counts one down", async () => {
    await setFast(db, { year: 2027, month: 2, day: 9 }, "toMakeUp");
    await setSetting(db, "earlierFasts", 2);
    await openMonth();
    expect(link(3)).toBeOnTheScreen();

    await fireEvent.press(day(/ 5 February 2027/));
    expect(fastChoices()).toEqual(["Not set", "Fasted", "Make-up fast"]);
    // A fast of one's own choice doesn't change the count.
    await fireEvent.press(choice("Fasted"));
    expect(link(3)).toBeOnTheScreen();
    await fireEvent.press(choice("Make-up fast"));
    expect(link(2)).toBeOnTheScreen();
  });

  test("a day still to come can't be recorded yet", async () => {
    await openMonth();
    await fireEvent.press(day(/ 18 February 2027/));
    expect(fastChoices()).toEqual([]);
    expect(
      screen.getByText("You can record this when the day comes"),
    ).toBeOnTheScreen();
  });

  test("moving the Hijri dates changes what is offered, not what is recorded", async () => {
    // The first of Ramadan as calculated, but the last of Shaban a day later.
    await setFast(db, { year: 2027, month: 2, day: 8 }, "toMakeUp");
    await setSetting(db, "hijriShift", 1);
    await openMonth();
    expect(link(1)).toBeOnTheScreen();

    await fireEvent.press(day(/ 8 February 2027, 30 Shaban 1448, To make up$/));
    expect(fastChoices()).toEqual(["Not set", "Fasted", "To make up"]);
    expect(choice("To make up")).toBeChecked();

    await fireEvent.press(choice("Not set"));
    expect(fastChoices()).toEqual(["Not set", "Fasted", "Make-up fast"]);
    await fireEvent.press(day(/ 9 February 2027, 1 Ramadan 1448$/));
    expect(fastChoices()).toEqual(["Not set", "Fasted", "To make up"]);
  });

  test("a mark takes no room of its own, so nothing moves", async () => {
    await setFast(db, { year: 2027, month: 2, day: 9 }, "fasted");
    await openMonth();
    const mark = day(/ 9 February 2027/).children.at(-1);
    expect(
      StyleSheet.flatten((mark as ReturnType<typeof day>).props.style).position,
    ).toBe("absolute");
  });

  test("says so when a fast can't be saved, and shows it as it was", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await openMonth();
    jest.spyOn(db, "run").mockRejectedValue(new Error("disk full"));
    await fireEvent.press(choice("Fasted"));
    expect(alert).toHaveBeenCalledWith("Fast not saved", expect.anything());
    expect(choice("Not set")).toBeChecked();
  });
});

describe("recording fasts in the day and week", () => {
  const open = () => renderRouter("./src/app", { initialUrl: "/prayer-times" });

  test("today's fast can be recorded in the day, and shows in the week and month", async () => {
    await open();
    expect(fastChoices()).toEqual(["Not set", "Fasted", "To make up"]);
    await fireEvent.press(choice("Fasted"));
    expect(await saved()).toEqual({ "2027-02-17": "fasted" });

    await fireEvent.press(choice("Week"));
    expect(
      day(/^Fast, Today, Wednesday, 17 February 2027, Fasted$/),
    ).toBeSelected();
    expect(choice("Fasted")).toBeChecked();
    await fireEvent.press(choice("Month"));
    expect(day(/ 17 February 2027, 10 Ramadan 1448, Fasted$/)).toBeSelected();
  });

  test("another day follows the arrows, and can be a make-up fast outside Ramadan", async () => {
    await setSetting(db, "earlierFasts", 2);
    jest.setSystemTime(new Date("2027-03-10T12:00:00Z"));
    await open();
    expect(fastChoices()).toEqual(["Not set", "Fasted", "Make-up fast"]);
    await fireEvent.press(choice("Make-up fast"));
    expect(link(1)).toBeOnTheScreen();

    await fireEvent.press(day(/^Previous day$/));
    expect(choice("Not set")).toBeChecked();
    await fireEvent.press(day(/^Previous day$/));
    expect(fastChoices()).toEqual(["Not set", "Fasted", "To make up"]);
  });

  test("any day of the week can be chosen and recorded, without leaving the week", async () => {
    await open();
    await fireEvent.press(choice("Week"));
    await fireEvent.press(day(/^Fast, Monday, 15 February 2027$/));
    expect(choice("Week")).toBeChecked();
    expect(screen.getByText("Your fast, Mon 15")).toBeOnTheScreen();

    await fireEvent.press(choice("To make up"));
    expect(await saved()).toEqual({ "2027-02-15": "toMakeUp" });
    expect(day(/^Fast, .* 15 February 2027, To make up$/)).toBeSelected();
    expect(link(1)).toBeOnTheScreen();

    await fireEvent.press(day(/^Fast, .* 18 February 2027$/));
    expect(fastChoices()).toEqual([]);
  });
});

describe("the fasts to make up", () => {
  test("open from the month and include those from before the app", async () => {
    await setFast(db, { year: 2027, month: 2, day: 9 }, "toMakeUp");
    await setFast(db, { year: 2027, month: 2, day: 3 }, "madeUp");
    await openMonth();
    await fireEvent.press(link(0));
    expect(screen).toHavePathname("/fasting");

    const input = screen.getByLabelText(/from before you used Inabah/);
    await fireEvent.changeText(input, "1x2");
    expect(input.props.value).toBe("12");
    expect((await getSettings(db)).earlierFasts).toBe(12);
    expect(screen.getByText("Left to make up").parent).toHaveTextContent(
      "Left to make up12",
    );

    await fireEvent.changeText(input, "");
    expect((await getSettings(db)).earlierFasts).toBe(0);
    await act(async () => {});
  });
});
