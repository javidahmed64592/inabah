import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { renderRouter, screen } from "expo-router/testing-library";

import { learnToPrayFiles } from "../scripts/learn-to-pray";

jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => {
    const { openNodeDb } = jest.requireActual("../test-utils/node-db");
    const { migrate } = jest.requireActual("@/storage/migrations");
    const db = openNodeDb();
    await migrate(db);
    return db;
  },
}));

// The files a public release doesn't have fail the test if anything loads
// them, as they fail the real build.
jest.mock("@/content/index", () => {
  throw new Error("Learn to Pray's content isn't in a public release.");
});

const ROOT = path.join(__dirname, "..");
const APP = path.join(ROOT, "src", "app");

// Before any of the app's code is loaded, which happens in the tests.
beforeAll(() => {
  process.env.EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY = "1";
});

afterAll(() => {
  delete process.env.EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY;
});

/** Opens the app with only the screens a public release has. */
async function openPublicRelease(initialUrl: string) {
  const files = (readdirSync(APP, { recursive: true }) as string[])
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => !learnToPrayFiles.includes(`src/app/${file}`));
  const routes = Object.fromEntries(
    files.map((file) => [
      file.replace(/\.tsx?$/, ""),
      jest.requireActual(path.join(APP, file)),
    ]),
  );
  await renderRouter(routes, { initialUrl });
}

test("every file to leave out exists", () => {
  const missing = learnToPrayFiles.filter(
    (file) => !existsSync(path.join(ROOT, file)),
  );
  expect(missing).toEqual([]);
});

describe("a public release", () => {
  test("opens on Prayer Times, without the Learn to Pray tab", async () => {
    await openPublicRelease("/");

    expect(screen).toHavePathname("/prayer-times");
    const titles = screen
      .getAllByRole("header", { hidden: true })
      .map((header) => header.props.children);
    expect(titles).toEqual(expect.arrayContaining(["Prayer Times", "Qibla"]));
    expect(screen.queryByText("Learn to Pray", { hidden: true })).toBeNull();
  });

  // On a phone, Expo Router passes the whole address, not only its path.
  test.each([
    ["inabah:///", "/prayer-times"],
    ["inabah://", "/prayer-times"],
    ["inabah:///qibla", "inabah:///qibla"],
    ["inabah://qibla", "inabah://qibla"],
  ])("opens %s at %s", (path, opened) => {
    const { redirectSystemPath } = jest.requireActual("@/app/+native-intent");

    expect(redirectSystemPath({ path })).toBe(opened);
  });

  test("still opens a link to another screen", async () => {
    await openPublicRelease("/qibla");

    expect(screen).toHavePathname("/qibla");
  });

  test("has no school of law in Settings, which only Learn to Pray uses", async () => {
    await openPublicRelease("/settings");

    expect(
      screen.getByRole("radio", { name: "Dark", hidden: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByText("School of law", { hidden: true })).toBeNull();
  });
});
