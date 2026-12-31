import { render } from "@testing-library/react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { SourceList } from "@/components/source-list";
import { contentFiles } from "@/content";
import type { Line, Source } from "@/content/schema";
import { sourcesAndReview } from "@/content/sources";

jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => {
    const { openNodeDb } = jest.requireActual("../test-utils/node-db");
    const { migrate } = jest.requireActual("@/storage/migrations");
    const db = openNodeDb();
    await migrate(db);
    return db;
  },
}));

/** The address of every source anywhere in the content, found by its shape. */
function urlsIn(value: unknown): string[] {
  if (value == null || typeof value !== "object") return [];
  const own = "url" in value ? [value.url as string] : [];
  return [...own, ...Object.values(value).flatMap(urlsIn)];
}

const draft = { text: "(Text)", status: "draft" as const };
const reviewed = {
  text: "(Text)",
  status: "reviewed" as const,
  reviewedBy: "(Reviewer)",
  reviewedOn: "2027-01-15",
};
const newSource: Source = {
  type: "hadith",
  name: "(New collection)",
  url: "https://example.com/new",
  reference: "(New hadith 1)",
};
const newLine: Line = {
  id: "new-line",
  arabic: reviewed,
  transliteration: draft,
  meaning: draft,
  source: newSource,
  grading: { grade: "(Grade)", by: "(Grader)" },
};

test("opens from Learn to Pray", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });

  await fireEvent.press(
    screen.getByText("Sources and review", { hidden: true }),
  );

  expect(screen).toHavePathname("/sources");
});

test("links to every source in the content once", async () => {
  await renderRouter("./src/app", { initialUrl: "/sources" });

  const links = screen.getAllByRole("link").map((link) => link.props.href);
  expect([...links].sort()).toEqual([...new Set(urlsIn(contentFiles))].sort());
});

test("shows gradings, where a source is used, and the credits", async () => {
  await renderRouter("./src/app", { initialUrl: "/sources" });

  expect(screen.getByText("Sunan Ibn Majah 897")).toBeOnTheScreen();
  expect(screen.getByText("Graded Sahih by Darussalam")).toBeOnTheScreen();
  // The Arabic and its English meaning.
  expect(
    screen.getAllByText("Used in: Al-Fatihah and Ameen, Al-Kawthar, Al-Ikhlas"),
  ).toHaveLength(2);
  expect(screen.getByText(/Copyright .* Tanzil Project/)).toBeOnTheScreen();
  expect(screen.getByText(/Pickthall/)).toBeOnTheScreen();
});

test("a source added to the content appears", async () => {
  const content = sourcesAndReview({
    ...contentFiles,
    lines: { ...contentFiles.lines, "new.json": [newLine] },
  });
  await render(<SourceList content={content} />);

  expect(screen.getByRole("link", { name: "(New hadith 1)" })).toHaveProp(
    "href",
    newSource.url,
  );
  expect(screen.getByText("Graded (Grade) by (Grader)")).toBeOnTheScreen();
});

describe("what has been reviewed", () => {
  test("says so when nothing has been", async () => {
    const content = sourcesAndReview({
      lines: { "new.json": [{ ...newLine, arabic: draft }] },
      prayers: {},
      guides: {},
    });
    await render(<SourceList content={content} />);

    expect(
      screen.getByText(/No religious teacher or scholar/),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("0 of 1 reviewed")).toHaveLength(3);
  });

  test("counts each kind of text and names the reviewer", async () => {
    const content = sourcesAndReview({
      lines: { "new.json": [newLine] },
      prayers: {},
      guides: {
        "guides/hanafi.json": {
          school: "hanafi",
          guides: [
            {
              id: "guide",
              title: "(Guide)",
              source: newSource,
              steps: [
                {
                  id: "step",
                  title: "(Step)",
                  instruction: reviewed,
                  lines: [{ line: "new-line", cue: draft }],
                },
              ],
            },
          ],
        },
      },
    });

    expect(content.progress).toEqual([
      { title: "Arabic", reviewed: 1, total: 1 },
      { title: "Transliteration", reviewed: 0, total: 1 },
      { title: "English meaning", reviewed: 0, total: 1 },
      { title: "Instructions", reviewed: 1, total: 2 },
    ]);
    expect(content.sources).toHaveLength(1);
    expect(content.sources[0].usedIn).toEqual(["(Guide)"]);

    await render(<SourceList content={content} />);
    expect(screen.getByText(/Reviewed by \(Reviewer\)\./)).toBeOnTheScreen();
    expect(screen.queryByText(/No religious teacher/)).toBeNull();
  });
});
