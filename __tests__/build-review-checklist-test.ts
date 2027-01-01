import { existsSync } from "node:fs";
import { join } from "node:path";

import {
  PICTURES,
  buildChecklist,
  parseQuestions,
  readContent,
} from "../scripts/build-review-checklist";
import { findDrafts } from "../scripts/check-release-content";
import { positions } from "@/content/schema";

// Placeholder text only: real Qur'an and hadith text is never written by
// hand, even in tests.
const draft = (text: string) => ({ text, status: "draft" });
const reviewed = (text: string) => ({
  text,
  status: "reviewed",
  reviewedBy: "A reviewer",
  reviewedOn: "2027-01-15",
});
const source = {
  type: "scholarly",
  name: "A source",
  url: "https://example.com",
  reference: "1",
};

type Row = {
  number: number;
  covers: object[];
  reviewed: object[];
  sameWordsAs?: number;
  title?: string;
  instruction?: string;
  text?: string;
};
type Section = { title: string; parts: { rows: Row[] }[]; blocks: any[] };

const rowsOf = (sections: Section[]) =>
  sections.flatMap(({ parts }) => parts.flatMap(({ rows }) => rows));

function build(line: object, rakahs: number, questions = "") {
  const steps = Array.from({ length: rakahs }, (_, index) => ({
    id: `step-${index}`,
    rakah: index + 1,
    position: "bowing",
    title: "Bow",
    instruction: draft("(instruction)"),
    lines: [
      { line: "first", cue: draft("(cue)"), repeat: 3 },
      { line: "first", cue: draft("(another cue)") },
      { line: "first" },
    ],
  }));
  const content = {
    lines: [{ id: "first", source, ...line }],
    prayers: [{ id: "prayer", title: "Prayer", source, steps }],
    guides: [],
    questions,
  };
  return buildChecklist(content).sections as Section[];
}

describe("the app's content", () => {
  const content = readContent();
  const checklist = buildChecklist(content);

  test("every draft text is in a row to tick", () => {
    const covered = new Set(
      rowsOf(checklist.sections).flatMap(({ covers }) => covers),
    );
    expect(covered.size).toBe(findDrafts().length);
  });

  test("every question is in it", () => {
    const asked = content.questions
      .split("\n")
      .filter((line: string) => line.startsWith("- "));
    const listed = (checklist.sections as Section[]).flatMap(({ blocks }) =>
      blocks.filter(({ type }) => type === "question"),
    );
    expect(listed.map(({ text }) => `- ${text}`).sort()).toEqual(asked.sort());
  });

  test("every position has a picture", () => {
    for (const position of positions) {
      expect(existsSync(join(PICTURES, `${position}.png`))).toBe(true);
    }
  });
});

describe("buildChecklist", () => {
  const drafts = {
    arabic: draft("(Arabic)"),
    transliteration: draft("(transliteration)"),
    meaning: draft("(meaning)"),
  };

  test("shows a line in full once, then by its number", () => {
    const [, first, again, last] = rowsOf(build(drafts, 1));

    expect(first.covers).toHaveLength(4);
    expect(first.sameWordsAs).toBeUndefined();
    expect(again.sameWordsAs).toBe(first.number);
    expect(last.text).toBe(`The words of number ${first.number}.`);
  });

  test("makes a repeated step one row, which covers its texts", () => {
    const rows = rowsOf(build(drafts, 2));

    expect(rows).toHaveLength(5);
    expect(rows[4].instruction).toBe(
      "The same as number 1 and the words under it.",
    );
    expect(rows[4].covers).toEqual([
      draft("(instruction)"),
      draft("(cue)"),
      draft("(another cue)"),
    ]);
  });

  test("makes each rakah repeated in another prayer one row, in one table", () => {
    const step = {
      position: "bowing",
      title: "Bow",
      instruction: draft("(instruction)"),
      lines: [{ line: "first" }],
    };
    const steps = (rakah: number) => [
      { ...step, id: `a-${rakah}`, rakah },
      { ...step, id: `b-${rakah}`, rakah, title: "Rise" },
    ];
    const { sections } = buildChecklist({
      lines: [{ id: "first", source, ...drafts }],
      prayers: [
        { id: "one", title: "One", source, steps: steps(1) },
        { id: "two", title: "Two", source, steps: [...steps(1), ...steps(2)] },
      ],
      guides: [],
      questions: "",
    });

    expect(sections).toHaveLength(1);
    const { parts } = (sections as Section[])[0];
    expect(parts).toHaveLength(2);
    expect(parts[1].rows.map(({ title }) => title)).toEqual([
      "Two, rakah 1",
      "Two, rakah 2",
    ]);
    for (const row of parts[1].rows) {
      expect(row.instruction).toBe("The same as One, rakah 1.");
      expect(row.covers).toHaveLength(2);
    }
  });

  test("leaves out reviewed texts from what a row covers", () => {
    const [, first] = rowsOf(
      build({ ...drafts, arabic: reviewed("(Arabic)") }, 1),
    );

    expect(first.covers).not.toContainEqual(reviewed("(Arabic)"));
    expect(first.reviewed).toEqual([reviewed("(Arabic)")]);
  });

  test("adds a section of questions that belongs to no content", () => {
    const sections = build(drafts, 1, "# Title\n\n## Other\n\n- Is it?");

    expect(sections.at(-1)).toMatchObject({
      title: "Other",
      blocks: [{ type: "question", text: "Is it?" }],
    });
  });
});

test("parseQuestions reads headings, paragraphs, questions and tables", () => {
  const markdown = [
    "# Title",
    "For developers.",
    "## Prayer",
    "Some words.",
    "### Rulings",
    "| Part | Ruling |",
    "| ---- | ------ |",
    "| One  | Two    |",
    "- Is it?",
  ].join("\n");

  expect(parseQuestions(markdown)).toEqual([
    {
      title: "Prayer",
      blocks: [
        { type: "paragraph", text: "Some words." },
        { type: "heading", text: "Rulings" },
        { type: "table", header: ["Part", "Ruling"], rows: [["One", "Two"]] },
        { type: "question", text: "Is it?" },
      ],
    },
  ]);
});
