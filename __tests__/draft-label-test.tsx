import { render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ArabicCheckScreen from "@/app/arabic-check";
import { DRAFT_LABEL, DraftLabel } from "@/components/draft-label";

describe("<DraftLabel />", () => {
  test("labels a draft", async () => {
    await render(<DraftLabel status="draft" />);

    expect(screen.getByText("Draft, not yet reviewed")).toBeOnTheScreen();
  });

  test("shows nothing once the text is reviewed", async () => {
    await render(<DraftLabel status="reviewed" />);

    expect(screen.queryByText(DRAFT_LABEL)).toBeNull();
  });

  test("labels the draft sample on the Arabic check screen", async () => {
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 411, height: 900 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <ArabicCheckScreen />
      </SafeAreaProvider>,
    );

    expect(screen.getByText(DRAFT_LABEL)).toBeOnTheScreen();
  });
});
