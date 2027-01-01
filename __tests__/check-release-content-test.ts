import { mkdirSync, writeFileSync } from "node:fs";

import { findDrafts } from "../scripts/check-release-content";
import { makeTempDir } from "../test-utils/node-db";

// Placeholder text only: real Qur'an and hadith text is never written by
// hand, even in tests.
const draft = (text: string) => ({ text, status: "draft" });
const reviewed = (text: string) => ({
  text,
  status: "reviewed",
  reviewedBy: "A reviewer",
  reviewedOn: "2027-01-15",
});

let dir: ReturnType<typeof makeTempDir>;

beforeEach(() => {
  dir = makeTempDir();
});

afterEach(() => {
  dir.remove();
});

function write(file: string, data: unknown) {
  const folder = file.includes("/") ? file.replace(/\/[^/]*$/, "") : "";
  if (folder) mkdirSync(dir.path(folder), { recursive: true });
  writeFileSync(dir.path(file), JSON.stringify(data));
}

describe("findDrafts", () => {
  test("finds nothing when every text is reviewed", () => {
    write("lines.json", [
      {
        id: "first",
        arabic: reviewed("(Arabic)"),
        transliteration: reviewed("(transliteration)"),
        meaning: reviewed("(meaning)"),
      },
    ]);

    expect(findDrafts(dir.path(""))).toEqual([]);
  });

  test("lists each draft text, with the ids of the items it is in", () => {
    write("lines.json", [
      {
        id: "first",
        arabic: reviewed("(Arabic)"),
        transliteration: draft("(transliteration)"),
        meaning: draft("(meaning)"),
      },
    ]);
    write("prayers/hanafi.json", {
      school: "hanafi",
      prayers: [
        {
          id: "two-rakah",
          steps: [
            {
              id: "opening",
              instruction: reviewed("(instruction)"),
              lines: [{ line: "first", cue: draft("(cue)") }],
            },
          ],
        },
      ],
    });

    expect(findDrafts(dir.path(""))).toEqual([
      "lines.json [0].transliteration (first)",
      "lines.json [0].meaning (first)",
      "prayers/hanafi.json prayers[0].steps[0].lines[0].cue (two-rakah › opening)",
    ]);
  });

  test("ignores samples, which only development builds load", () => {
    write("samples/arabic-check.json", { id: "sample", status: "draft" });

    expect(findDrafts(dir.path(""))).toEqual([]);
  });

  test("ignores files that are left out of the app, and no others", () => {
    write("lines.json", [{ id: "first", meaning: draft("(meaning)") }]);
    write("other.json", [{ id: "second", meaning: draft("(meaning)") }]);

    expect(findDrafts(dir.path(""), [dir.path("lines.json")])).toEqual([
      "other.json [0].meaning (second)",
    ]);
  });
});
