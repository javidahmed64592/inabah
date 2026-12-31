import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PrayerPractice } from "@/components/prayer-practice";
import { findLine, findPrayer } from "@/content/prayers";
import { firstWord, type HelpLevel } from "@/practice/help-levels";

const prayer = findPrayer("hanafi", "two-rakah")!;
const bow = prayer.steps.find((step) => step.id === "rakah-1-bow")!;
const [takbir, ruku] = bow.lines.map(({ line }) => findLine(line));

const practice = (help: HelpLevel, known: string[] = []) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 392, height: 820 },
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
    }}
  >
    <PrayerPractice
      prayer={prayer}
      initialStep={bow.id}
      onStepChange={() => {}}
      pace="slow"
      help={help}
      known={new Set(known)}
    />
  </SafeAreaProvider>
);

/** What can be seen of a line: hidden words aren't found, only their room. */
const seen = (line: typeof takbir) =>
  [line.arabic, line.transliteration, line.meaning].map(
    ({ text }) => screen.queryByText(text) != null,
  );
const all = [true, true, true];
const none = [false, false, false];
const showButtons = () =>
  screen.queryAllByRole("button", { name: "Show the words" });

/** What every level shows: the position, what to do, and when to speak. */
function expectGuidance() {
  expect(screen.getByRole("image")).toBeOnTheScreen();
  expect(screen.getByRole("header", { name: bow.title })).toBeOnTheScreen();
  expect(screen.getByText(bow.instruction.text)).toBeOnTheScreen();
  expect(screen.getByText("While bowing")).toBeOnTheScreen();
  expect(screen.getByText("Say 3 times")).toBeOnTheScreen();
}

test("Everything shows all the words", async () => {
  await render(practice("all", ["takbir", "ruku"]));

  expectGuidance();
  expect(seen(takbir)).toEqual(all);
  expect(seen(ruku)).toEqual(all);
  expect(showButtons()).toHaveLength(0);
});

test("Hide the lines I know hides only those", async () => {
  await render(practice("known", ["ruku"]));

  expectGuidance();
  expect(seen(takbir)).toEqual(all);
  expect(seen(ruku)).toEqual(none);
  expect(showButtons()).toHaveLength(1);
});

test("First word only shows the first word of the Arabic and transliteration", async () => {
  await render(practice("first"));

  expectGuidance();
  for (const line of [takbir, ruku]) {
    expect(seen(line)).toEqual(none);
    for (const { text } of [line.arabic, line.transliteration]) {
      expect(screen.getByText(firstWord(text))).toBeOnTheScreen();
    }
  }
  expect(showButtons()).toHaveLength(2);
});

test("Position only hides all the words", async () => {
  await render(practice("none"));

  expectGuidance();
  expect(seen(takbir)).toEqual(none);
  expect(seen(ruku)).toEqual(none);
  expect(screen.queryByText(/…/)).toBeNull();
  expect(showButtons()).toHaveLength(2);
});

test.each(["known", "first", "none"] as const)(
  "with %s, Show the words shows the whole step, until it is left",
  async (help) => {
    await render(practice(help, ["takbir", "ruku"]));

    await fireEvent.press(showButtons()[0]);
    expect(seen(takbir)).toEqual(all);
    expect(seen(ruku)).toEqual(all);
    expect(showButtons()).toHaveLength(0);

    // Going on and back again, they are hidden once more.
    await fireEvent.press(screen.getByRole("button", { name: "Next" }));
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(seen(takbir)).toEqual(none);
    expect(seen(ruku)).toEqual(none);
  },
);

test("hidden words keep their room, so showing them moves nothing", async () => {
  await render(practice("none"));

  const hidden = screen.getByText(ruku.arabic.text, {
    includeHiddenElements: true,
  });
  expect(hidden).toBeOnTheScreen();
});

test("a new level hides words that were asked for", async () => {
  const { rerender } = await render(practice("none"));
  await fireEvent.press(showButtons()[0]);

  await rerender(practice("first"));

  expect(seen(ruku)).toEqual(none);
});

test("firstWord keeps a single word as it is, and marks what is left out", () => {
  expect(firstWord("one two three")).toBe("one …");
  expect(firstWord("one")).toBe("one");
});
