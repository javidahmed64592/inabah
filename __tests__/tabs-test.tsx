import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

// The root layout opens the app's database, which needs expo-sqlite's native
// code; use a real SQLite database in memory instead.
jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => {
    const { openNodeDb } = jest.requireActual("../test-utils/node-db");
    const { migrate } = jest.requireActual("@/storage/migrations");
    const db = openNodeDb();
    await migrate(db);
    return db;
  },
}));

describe("tabs", () => {
  test.each([
    ["/", "Learn to Pray"],
    ["/prayer-times", "Prayer Times"],
    ["/qibla", "Qibla"],
  ])("%s opens the %s tab", async (url, title) => {
    await renderRouter("./src/app", { initialUrl: url });

    // Native tabs render every tab's screen at once, so check the route the
    // router opened, then that its screen is there.
    expect(screen).toHavePathname(url);
    expect(
      screen.getByRole("header", { name: title, hidden: true }),
    ).toBeOnTheScreen();
  });

  test.each([
    ["/", 0],
    ["/prayer-times", 1],
    ["/qibla", 2],
  ])("the gear at the top of %s opens Settings", async (url, tab) => {
    await renderRouter("./src/app", { initialUrl: url });
    expect(screen.queryByRole("radio", { name: "Hanafi" })).toBeNull();

    // Every tab's screen is there at once, each with its own gear.
    const gears = screen.getAllByRole("link", {
      name: "Settings",
      hidden: true,
    });
    expect(gears).toHaveLength(3);
    await fireEvent.press(gears[tab]);

    expect(screen).toHavePathname("/settings");
    expect(
      screen.getByRole("radio", { name: "Hanafi", hidden: true }),
    ).toBeOnTheScreen();
  });

  test("an unknown address doesn't open a tab", async () => {
    await renderRouter("./src/app", { initialUrl: "/no-such-tab" });

    expect(screen).toHavePathname("/no-such-tab");
    expect(screen.queryByRole("header", { name: "Qibla" })).toBeNull();
  });
});
