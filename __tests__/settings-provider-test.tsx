import { fireEvent, render, screen } from "@testing-library/react-native";
import { Appearance, Pressable, Text } from "react-native";

import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { getSettings, setSetting } from "@/storage/settings";
import { SettingsProvider, useSettings } from "@/storage/settings-provider";
import { StorageProvider } from "@/storage/storage-provider";

import { openNodeDb } from "../test-utils/node-db";

let setColorScheme: jest.SpyInstance;
// What happened, in order: themes applied and themes shown.
let events: string[] = [];

beforeEach(() => {
  events = [];
  setColorScheme = jest
    .spyOn(Appearance, "setColorScheme")
    .mockImplementation((scheme) => {
      events.push(`applied ${scheme}`);
    });
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function migrated(): Promise<Db> {
  const db = openNodeDb();
  await migrate(db);
  return db;
}

function ShowsTheme({ name }: { name: string }) {
  const { settings } = useSettings();
  events.push(`shown ${settings.theme}`);
  return (
    <Text>
      {name}: {settings.theme}
    </Text>
  );
}

function SavesDark() {
  const { changeSetting } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => changeSetting("theme", "dark")}
    >
      <Text>Dark</Text>
    </Pressable>
  );
}

async function renderWith(db: Db, onLoaded?: () => void) {
  await render(
    <StorageProvider open={async () => db}>
      <SettingsProvider onLoaded={onLoaded}>
        <ShowsTheme name="first" />
        <ShowsTheme name="second" />
        <SavesDark />
      </SettingsProvider>
    </StorageProvider>,
  );
}

describe("<SettingsProvider />", () => {
  test("starts with the defaults, following the system's theme", async () => {
    const onLoaded = jest.fn();
    await renderWith(await migrated(), onLoaded);

    expect(await screen.findByText("first: system")).toBeOnTheScreen();
    expect(setColorScheme).toHaveBeenCalledWith("auto");
    expect(onLoaded).toHaveBeenCalledTimes(1);
  });

  test("applies the saved theme before showing the app", async () => {
    const db = await migrated();
    await setSetting(db, "theme", "light");
    await renderWith(db);

    expect(await screen.findByText("first: light")).toBeOnTheScreen();
    expect(events[0]).toBe("applied light");
    expect(events).not.toContain("shown system");
  });

  test("a change is saved, applied and seen everywhere straight away", async () => {
    const db = await migrated();
    await renderWith(db);
    await screen.findByText("first: system");

    await fireEvent.press(screen.getByRole("button", { name: "Dark" }));

    expect(await screen.findByText("first: dark")).toBeOnTheScreen();
    expect(screen.getByText("second: dark")).toBeOnTheScreen();
    expect(setColorScheme).toHaveBeenLastCalledWith("dark");
    expect((await getSettings(db)).theme).toBe("dark");
  });

  test("uses the defaults if the settings can't be read", async () => {
    const db = await migrated();
    const broken: Db = {
      ...db,
      all: () => Promise.reject(new Error("disk error")),
    };
    const onLoaded = jest.fn();
    await renderWith(broken, onLoaded);

    expect(await screen.findByText("first: system")).toBeOnTheScreen();
    expect(onLoaded).toHaveBeenCalledTimes(1);
  });

  test("useSettings needs a provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(render(<ShowsTheme name="alone" />)).rejects.toThrow(
      /useSettings must be used inside <SettingsProvider>/,
    );
  });
});
