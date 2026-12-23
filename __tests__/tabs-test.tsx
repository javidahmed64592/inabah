import { renderRouter, screen } from "expo-router/testing-library";

describe("tabs", () => {
  test.each([
    ["/", "Learn to Pray"],
    ["/prayer-times", "Prayer Times"],
    ["/qibla", "Qibla"],
    ["/settings", "Settings"],
  ])("%s opens the %s tab", async (url, title) => {
    await renderRouter("./src/app", { initialUrl: url });

    // Native tabs render every tab's screen at once, so check the route the
    // router opened, then that its screen is there.
    expect(screen).toHavePathname(url);
    expect(
      screen.getByRole("header", { name: title, hidden: true }),
    ).toBeOnTheScreen();
  });

  test("an unknown address doesn't open a tab", async () => {
    await renderRouter("./src/app", { initialUrl: "/no-such-tab" });

    expect(screen).toHavePathname("/no-such-tab");
    expect(screen.queryByRole("header", { name: "Qibla" })).toBeNull();
  });
});
