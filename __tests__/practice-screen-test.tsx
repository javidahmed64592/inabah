import { render, within } from "@testing-library/react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { StyleSheet } from "react-native";

import { DRAFT_LABEL } from "@/components/draft-label";
import { positionLabels } from "@/components/prayer-figure";
import { PrayerLine } from "@/components/prayer-line";
import { rakahName } from "@/components/rakah-names";
import { findLine, findPrayer } from "@/content/prayers";
import type { Line } from "@/content/schema";
import type { Db } from "@/storage/db";
import { setLineKnown } from "@/storage/known-lines";
import { getSettings, setSetting } from "@/storage/settings";

let mockDb: Db;
jest.mock("@/storage/open", () => ({ openAppDatabase: async () => mockDb }));

beforeEach(async () => {
  const { openNodeDb } = jest.requireActual("../test-utils/node-db");
  const { migrate } = jest.requireActual("@/storage/migrations");
  mockDb = openNodeDb();
  await migrate(mockDb);
});

const fajr = findPrayer("hanafi", "fajr")!;
const { steps } = fajr;
const last = steps.length - 1;

const open = () => renderRouter("./src/app", { initialUrl: "/practice" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tap = (name: string | RegExp) => fireEvent.press(button(name));

/** Checks the screen shows this step, all of it, and marks it on the bar. */
function expectStep(index: number, steps = fajr.steps) {
  const step = steps[index];
  expect(
    screen.getByText(
      `${rakahName(step.rakah)}, step ${index + 1} of ${steps.length}`,
    ),
  ).toBeOnTheScreen();
  expect(screen.getByRole("header", { name: step.title })).toBeOnTheScreen();
  expect(screen.getByText(step.instruction.text)).toBeOnTheScreen();
  expect(
    screen.getByRole("image", { name: positionLabels[step.position] }),
  ).toBeOnTheScreen();
  for (const { line: id } of step.lines) {
    const { arabic, transliteration, meaning } = findLine(id);
    for (const { text } of [arabic, transliteration, meaning]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  }
  // One draft label for the instruction and one for each line.
  expect(screen.getAllByText(DRAFT_LABEL)).toHaveLength(1 + step.lines.length);
  const selected = screen.getAllByRole("button", { selected: true });
  expect(selected).toHaveLength(1);
  expect(selected[0]).toHaveProp(
    "accessibilityLabel",
    `Step ${index + 1}, ${rakahName(step.rakah)}: ${step.title}`,
  );
}

describe("the practice screen", () => {
  test("opens from Learn to Pray, at the first step, with the practice note", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });

    await fireEvent.press(
      screen.getByText("Practise the prayer", { hidden: true }),
    );

    expect(screen).toHavePathname("/practice");
    expectStep(0);
    expect(
      screen.getByText(/^For practice outside prayer, not/),
    ).toBeOnTheScreen();
  });

  test("Next goes through every step to the last, and Back to the first", async () => {
    await open();

    expect(button("Back")).toBeDisabled();
    for (let index = 1; index <= last; index++) {
      await tap("Next");
      expectStep(index);
    }
    expect(button("Next")).toBeDisabled();
    expect(button("Back")).toBeEnabled();

    for (let index = last - 1; index >= 0; index--) {
      await tap("Back");
      expectStep(index);
    }
    expect(button("Back")).toBeDisabled();
    expect(button("Next")).toBeEnabled();
  });

  test("the bar jumps to any step, and to the start of each part", async () => {
    await open();

    for (const index of [last, 0, 12, 4]) {
      await tap(new RegExp(`^Step ${index + 1},`));
      expectStep(index);
    }
    for (const [name, id] of [
      ["Second rakah", "rakah-2-fatihah"],
      ["Closing", "tashahhud"],
      ["First rakah", "rakah-1-begin"],
    ]) {
      await tap(`Go to the start: ${name}`);
      expectStep(steps.findIndex((step) => step.id === id));
    }
  });

  test("another prayer can be chosen, starts at the beginning, and is kept", async () => {
    const dhuhr = findPrayer("hanafi", "dhuhr")!;
    const first = await open();
    expect(screen.getByRole("radio", { name: "Fajr, 2 rakahs" })).toBeChecked();
    await tap(/^Step 21,/);

    await fireEvent.press(
      screen.getByRole("radio", { name: "Dhuhr, 4 rakahs" }),
    );

    expect(
      screen.getByRole("radio", { name: "Dhuhr, 4 rakahs" }),
    ).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Fajr, 2 rakahs" }),
    ).not.toBeChecked();
    expectStep(0, dhuhr.steps);
    for (const [name, id] of [
      ["Third rakah", "rakah-3-fatihah"],
      ["Fourth rakah", "rakah-4-fatihah"],
      ["Closing", "tashahhud"],
    ]) {
      await tap(`Go to the start: ${name}`);
      expectStep(
        dhuhr.steps.findIndex((step) => step.id === id),
        dhuhr.steps,
      );
    }

    // From the end of a long prayer to a shorter one.
    await tap(new RegExp(`^Step ${dhuhr.steps.length},`));
    await fireEvent.press(
      screen.getByRole("radio", { name: "Maghrib, 3 rakahs" }),
    );
    const maghrib = findPrayer("hanafi", "maghrib")!;
    expectStep(0, maghrib.steps);
    await tap("Next");
    await first.unmount();

    await open();

    expect(
      screen.getByRole("radio", { name: "Maghrib, 3 rakahs" }),
    ).toBeChecked();
    expectStep(1, maghrib.steps);
  });

  test("choosing another prayer stops playing", async () => {
    await open();
    await tap("Play");

    await fireEvent.press(screen.getByRole("radio", { name: /^Asr/ }));

    expect(button("Play")).toBeOnTheScreen();
    expect(screen.queryByTestId("marked-line")).toBeNull();
  });

  test("shows the first prayer if the saved one no longer exists", async () => {
    await setSetting(mockDb, "practicePrayer", "no-such-prayer");

    await open();

    expect(screen.getByRole("radio", { name: /^Fajr/ })).toBeChecked();
    expectStep(0);
  });

  test("shows when to say a line and how many times", async () => {
    await open();
    await tap(/^Step 5,/);

    expect(screen.getByText("As you bow")).toBeOnTheScreen();
    expect(screen.getByText("While bowing")).toBeOnTheScreen();
    expect(screen.getAllByText(/^Say \d+ times$/)).toHaveLength(1);
    expect(screen.getByText("Say 3 times")).toBeOnTheScreen();
  });

  test("keeps the place", async () => {
    const first = await open();
    await tap(/^Step 7,/);
    await tap("Next");
    expect((await getSettings(mockDb)).practiceStep).toBe(steps[7].id);
    await first.unmount();

    await open();

    expectStep(7);
  });

  test("Options changes the pace and the words shown, and keeps them", async () => {
    await open();
    await tap("Options");
    expect(screen).toHavePathname("/practice-options");

    for (const name of ["Steady", /^First word only/]) {
      await fireEvent.press(screen.getByRole("radio", { name }));
      expect(screen.getByRole("radio", { name })).toBeChecked();
    }

    expect(await getSettings(mockDb)).toMatchObject({
      practicePace: "steady",
      practiceHelp: "first",
    });
  });

  test("hides the lines ticked as known", async () => {
    await setLineKnown(mockDb, "ruku", true);
    await setSetting(mockDb, "practiceHelp", "known");
    await setSetting(mockDb, "practiceStep", "rakah-1-bow");

    await open();

    expect(screen.queryByText(findLine("ruku").meaning.text)).toBeNull();
    expect(screen.getByText(findLine("takbir").meaning.text)).toBeOnTheScreen();
  });

  test("starts from the beginning if the saved step no longer exists", async () => {
    await setSetting(mockDb, "practiceStep", "no-such-step");

    await open();

    expectStep(0);
  });
});

describe("a line", () => {
  const reviewed = {
    status: "reviewed",
    reviewedBy: "(Reviewer)",
    reviewedOn: "2026-01-01",
  } as const;
  const line: Line = {
    id: "line",
    arabic: { text: "(Arabic)", ...reviewed },
    transliteration: { text: "(Transliteration)", status: "draft" },
    meaning: { text: "(Meaning)", ...reviewed },
    source: {
      type: "scholarly",
      name: "(Source)",
      url: "https://example.com",
      reference: "(Reference)",
    },
  };

  test("labels only the drafts once some of it is reviewed", async () => {
    await render(<PrayerLine line={line} use={{}} />);

    const label = screen.getByText(DRAFT_LABEL);
    const shown = within(label.parent!.parent!)
      .getAllByText(/./)
      .map((text) => text.props.children);
    expect(shown.indexOf(DRAFT_LABEL)).toBe(
      shown.indexOf("(Transliteration)") + 1,
    );
  });

  test("has no label once all of it is reviewed", async () => {
    const transliteration = { text: "(Transliteration)", ...reviewed };
    await render(<PrayerLine line={{ ...line, transliteration }} use={{}} />);

    expect(screen.queryByText(DRAFT_LABEL)).toBeNull();
  });

  test("wraps instead of being cut off", async () => {
    await render(<PrayerLine line={line} use={{ repeat: 3 }} />);

    for (const text of screen.getAllByText(/./)) {
      expect(text.props.numberOfLines).toBeUndefined();
      expect(StyleSheet.flatten(text.props.style).height).toBeUndefined();
    }
  });
});

test("names each part of a prayer", () => {
  expect(([1, 2, 3, 4, 5, "closing"] as const).map(rakahName)).toEqual([
    "First rakah",
    "Second rakah",
    "Third rakah",
    "Fourth rakah",
    "Rakah 5",
    "Closing",
  ]);
});
