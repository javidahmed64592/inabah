import { within } from "@testing-library/react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Alert } from "react-native";

import { DRAFT_LABEL } from "@/components/draft-label";
import { contentFiles } from "@/content";
import { findLine } from "@/content/prayers";
import type { PrayersFile } from "@/content/schema";
import { wordGroups } from "@/content/word-groups";
import type { Db } from "@/storage/db";
import { getKnownLines, setLineKnown } from "@/storage/known-lines";

let mockDb: Db;
jest.mock("@/storage/open", () => ({ openAppDatabase: async () => mockDb }));

beforeEach(async () => {
  const { openNodeDb } = jest.requireActual("../test-utils/node-db");
  const { migrate } = jest.requireActual("@/storage/migrations");
  mockDb = openNodeDb();
  await migrate(mockDb);
});

const groups = wordGroups("hanafi");
const ids = groups.flatMap((group) => group.lines);

const open = () => renderRouter("./src/app", { initialUrl: "/words" });
const box = (id: string) =>
  screen.getByRole("checkbox", {
    name: `I know: ${findLine(id).transliteration.text}`,
  });
const count = (known: number) =>
  screen.getByText(`${known} of ${ids.length} lines known`);

test("every line of every prayer is in one group, once", () => {
  expect(new Set(ids).size).toBe(ids.length);
  for (const file of Object.values(contentFiles.prayers) as PrayersFile[]) {
    const said = file.prayers.flatMap((prayer) =>
      prayer.steps.flatMap((step) => step.lines.map(({ line }) => line)),
    );
    const listed = wordGroups(file.school).flatMap((group) => group.lines);
    expect(new Set(listed)).toEqual(new Set(said));
  }
});

describe("the words screen", () => {
  test("opens from Learn to Pray", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });

    await fireEvent.press(
      screen.getByText("Words of the prayer", { hidden: true }),
    );

    expect(screen).toHavePathname("/words");
  });

  test("lists every line in its group, with its texts, box and draft label", async () => {
    await open();

    for (const { title } of groups) {
      expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
    }
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(ids.length);
    ids.forEach((id, index) => {
      const { arabic, transliteration, meaning } = findLine(id);
      const row = within(boxes[index].parent!);
      for (const { text } of [arabic, transliteration, meaning]) {
        expect(row.getByText(text)).toBeOnTheScreen();
      }
      expect(row.getByText(arabic.text)).toHaveProp(
        "accessibilityLanguage",
        "ar",
      );
      expect(row.getByText(DRAFT_LABEL)).toBeOnTheScreen();
      expect(boxes[index]).not.toBeChecked();
    });
    expect(count(0)).toBeOnTheScreen();
  });

  test("ticks and unticks lines, counts them and keeps them", async () => {
    const first = await open();

    await fireEvent.press(box("takbir"));
    // Anywhere on the line works, not just the box.
    await fireEvent.press(screen.getByText(findLine("ameen").meaning.text));
    expect(box("takbir")).toBeChecked();
    expect(box("ameen")).toBeChecked();
    expect(count(2)).toBeOnTheScreen();

    await fireEvent.press(box("takbir"));
    expect(box("takbir")).not.toBeChecked();
    expect(count(1)).toBeOnTheScreen();
    await first.unmount();

    await open();
    expect(box("ameen")).toBeChecked();
    expect(count(1)).toBeOnTheScreen();
    expect(await getKnownLines(mockDb)).toEqual(new Set(["ameen"]));
  });

  test("counts only lines that are in the list", async () => {
    await setLineKnown(mockDb, "no-longer-a-line", true);
    await setLineKnown(mockDb, "salam", true);

    await open();

    expect(count(1)).toBeOnTheScreen();
  });

  test("says so if a tick can't be saved, and doesn't show it", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await open();
    jest.spyOn(mockDb, "run").mockRejectedValueOnce(new Error("(Error)"));

    await fireEvent.press(box("takbir"));

    expect(alert).toHaveBeenCalledWith("Tick not saved", expect.any(String));
    expect(box("takbir")).not.toBeChecked();
    expect(count(0)).toBeOnTheScreen();
    alert.mockRestore();
  });
});
