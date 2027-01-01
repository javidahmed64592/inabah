import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Alert, Appearance } from "react-native";

import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { getSettings } from "@/storage/settings";

import { makeTempDir, openNodeDb, type NodeDb } from "../test-utils/node-db";

// The app opens whatever database the test gives it.
let mockDatabase: Db;
jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => mockDatabase,
}));

let setColorScheme: jest.SpyInstance;
let dir: ReturnType<typeof makeTempDir>;
let open: NodeDb[];

beforeEach(() => {
  setColorScheme = jest
    .spyOn(Appearance, "setColorScheme")
    .mockImplementation(() => {});
  dir = makeTempDir();
  open = [];
});

// The testing library unmounts the app after each test, before this runs.
afterEach(() => {
  open.forEach((db) => db.close());
  dir.remove();
  jest.restoreAllMocks();
});

/** Opens the app's database file, as the app does when it starts. */
async function openDatabaseFile(): Promise<NodeDb> {
  const db = openNodeDb(dir.path("inabah.db"));
  open.push(db);
  await migrate(db);
  return db;
}

async function openSettings(db: Db) {
  mockDatabase = db;
  await renderRouter("./src/app", { initialUrl: "/settings" });
}

function choice(name: string) {
  return screen.getByRole("radio", { name, hidden: true });
}

describe("Settings", () => {
  test("shows the defaults, and that other schools will follow", async () => {
    await openSettings(await openDatabaseFile());

    expect(choice("Hanafi")).toBeChecked();
    expect(
      screen.getByText(/Other schools will be added/, { hidden: true }),
    ).toBeOnTheScreen();
    expect(choice("Same as the phone")).toBeChecked();
    expect(choice("Light")).not.toBeChecked();
    expect(choice("Dark")).not.toBeChecked();
  });

  test("credits Tanzil, with a link, and the translation", async () => {
    await openSettings(await openDatabaseFile());

    expect(
      screen.getByText(/Tanzil Quran Text .* Tanzil Project/, { hidden: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("link", { name: "tanzil.net", hidden: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/Pickthall.*last updated September 4, 2010/, {
        hidden: true,
      }),
    ).toBeOnTheScreen();
  });

  test("a new theme is applied straight away and kept after a restart", async () => {
    const db = await openDatabaseFile();
    await openSettings(db);

    await fireEvent.press(choice("Dark"));

    expect(choice("Dark")).toBeChecked();
    expect(choice("Same as the phone")).not.toBeChecked();
    expect(setColorScheme).toHaveBeenLastCalledWith("dark");
    expect((await getSettings(db)).theme).toBe("dark");

    // Close the app and the database, then open them again.
    screen.unmount();
    db.close();
    open.pop();
    setColorScheme.mockClear();
    await openSettings(await openDatabaseFile());

    expect(choice("Dark")).toBeChecked();
    expect(setColorScheme).toHaveBeenCalledWith("dark");
  });

  test("says so if a setting can't be saved, and keeps the old one", async () => {
    const db = await openDatabaseFile();
    await openSettings({
      ...db,
      run: () => Promise.reject(new Error("disk full")),
    });

    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});

    await fireEvent.press(choice("Light"));

    // In a dialog, so that nothing on the screen moves.
    expect(alert).toHaveBeenCalledWith(
      "Setting not saved",
      "Inabah couldn't save that setting. Please try again.",
    );
    expect(choice("Same as the phone")).toBeChecked();
    expect(choice("Light")).not.toBeChecked();
  });
});
