import { render } from "@testing-library/react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { DRAFT_LABEL } from "@/components/draft-label";
import { LearningHelp } from "@/components/learning-help";
import { findGuide } from "@/content/guides";
import { findLine } from "@/content/prayers";
import type { Guide } from "@/content/schema";
import { wordGroups } from "@/content/word-groups";

jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => {
    const { openNodeDb } = jest.requireActual("../test-utils/node-db");
    const { migrate } = jest.requireActual("@/storage/migrations");
    const db = openNodeDb();
    await migrate(db);
    return db;
  },
}));

const guide = findGuide("hanafi", "learning-fatihah")!;
const lineIds = guide.steps.flatMap((step) => step.lines.map((l) => l.line));

test("opens from Learn to Pray", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });

  await fireEvent.press(
    screen.getByText("Still learning Al-Fatihah?", { hidden: true }),
  );

  expect(screen).toHavePathname("/still-learning");
});

test("shows the words and all the advice, each marked as a draft", async () => {
  await renderRouter("./src/app", { initialUrl: "/still-learning" });

  expect(lineIds).toHaveLength(5);
  for (const id of lineIds) {
    const line = findLine(id);
    for (const text of [line.arabic, line.transliteration, line.meaning]) {
      expect(screen.getByText(text.text)).toBeOnTheScreen();
    }
  }
  for (const { title, instruction } of guide.steps) {
    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(screen.getByText(instruction.text)).toBeOnTheScreen();
  }
  expect(screen.getAllByText(DRAFT_LABEL)).toHaveLength(
    lineIds.length + guide.steps.length,
  );
});

test("says, before the words, that it is temporary and to ask an imam", () => {
  const [, temporary, ask, words] = guide.steps;
  expect(temporary.title).toBe("This is only while you learn");
  expect(temporary.instruction.source?.type).toBe("scholarly");
  expect(ask.instruction.text).toMatch(/imam/);
  expect(words.lines).toHaveLength(lineIds.length);
});

test("links to the hadith with its grading, and to each other source once", async () => {
  await renderRouter("./src/app", { initialUrl: "/still-learning" });

  const links = screen.getAllByRole("link");
  expect(links.map((link) => link.props.href)).toEqual([
    "https://sunnah.com/abudawud:832",
    "https://seekersguidance.org/answers/hanafi-fiqh/is-there-any-abridged-form-of-prayer-until-i-learn-full-prayer/",
  ]);
  expect(links[0]).toHaveTextContent("Sunan Abi Dawud 832 (Hasan, al-Albani)");
});

test("keeps these words out of the list of the prayer's words", () => {
  const listed = wordGroups("hanafi").flatMap((group) => group.lines);
  for (const id of lineIds) expect(listed).not.toContain(id);
});

test("reviewed advice has no draft label", async () => {
  const reviewed: Guide = {
    ...guide,
    steps: [
      {
        id: "part",
        title: "(Title)",
        instruction: {
          text: "(Instruction)",
          status: "reviewed",
          reviewedBy: "(Reviewer)",
          reviewedOn: "2026-01-01",
        },
        lines: [],
      },
    ],
  };
  await render(<LearningHelp guide={reviewed} />);

  expect(screen.getByText("(Instruction)")).toBeOnTheScreen();
  expect(screen.queryByText(DRAFT_LABEL)).toBeNull();
});
