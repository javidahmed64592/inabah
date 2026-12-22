import { render, screen } from "@testing-library/react-native";

import StartScreen from "@/app/index";

describe("<StartScreen />", () => {
  test("shows the app name as its heading", async () => {
    await render(<StartScreen />);

    expect(screen.getByRole("header", { name: "Inabah" })).toBeOnTheScreen();
  });
});
