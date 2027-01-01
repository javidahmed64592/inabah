import type { GuidesFile, Line, PrayersFile } from "@/content/schema";
import { validateContent } from "@/content/validate";

// Placeholder text only: real Qur'an and hadith text is never written by
// hand, even in tests.
const draft = (text: string) => ({ text, status: "draft" as const });

const quranSource = {
  type: "quran" as const,
  name: "A Qur'an text",
  url: "https://example.org/quran",
  reference: "1:1",
};

function line(id: string): Line {
  return {
    id,
    arabic: draft("(Arabic)"),
    transliteration: draft("(transliteration)"),
    meaning: draft("(meaning)"),
    source: { ...quranSource },
  };
}

function prayers(): PrayersFile {
  return {
    school: "hanafi",
    parts: [
      {
        id: "standing-part",
        source: {
          type: "scholarly",
          name: "A book of fiqh",
          url: "https://example.org/fiqh",
          reference: "Chapter 1",
        },
        steps: [
          {
            id: "opening",
            position: "standing",
            title: "Opening",
            instruction: draft("(instruction)"),
            lines: [{ line: "first", repeat: 1, cue: draft("(cue)") }],
          },
          {
            id: "bowing",
            position: "bowing",
            title: "Bowing",
            instruction: draft("(instruction)"),
            lines: [{ line: "second", repeat: 3 }],
          },
        ],
      },
    ],
    prayers: [
      {
        id: "fajr",
        title: "Fajr",
        source: {
          type: "scholarly",
          name: "A book of fiqh",
          url: "https://example.org/fiqh",
          reference: "Chapter 1",
        },
        parts: [
          { part: "standing-part", rakah: 1 },
          { part: "standing-part", rakah: 2 },
        ],
      },
    ],
  };
}

function guides(): GuidesFile {
  return {
    school: "hanafi",
    guides: [
      {
        id: "wudu",
        title: "Wudu",
        source: {
          type: "scholarly",
          name: "A book of fiqh",
          url: "https://example.org/fiqh",
          reference: "Chapter 2",
        },
        steps: [
          {
            id: "intention",
            title: "Intention",
            instruction: draft("(instruction)"),
            lines: [{ line: "first" }],
          },
        ],
      },
    ],
  };
}

/** Valid content, to break one thing at a time. */
function content(): {
  lines: Record<string, unknown[]>;
  prayers: Record<string, unknown>;
  guides: Record<string, unknown>;
} {
  return {
    lines: { "lines.json": [line("first"), line("second")] },
    prayers: { "prayers/hanafi.json": prayers() },
    guides: { "guides/hanafi.json": guides() },
  };
}

/** Lets a test break the content in ways its types don't allow. */
type Loose = any;

describe("validateContent", () => {
  test("valid content has no problems", () => {
    expect(validateContent(content())).toEqual([]);
  });

  test("no content has no problems", () => {
    expect(validateContent({ lines: {}, prayers: {}, guides: {} })).toEqual([]);
  });

  describe("a missing source", () => {
    test("on a line", () => {
      const files = content();
      delete (files.lines["lines.json"][0] as Loose).source;

      expect(validateContent(files)).toEqual([
        "lines.json [0].source: missing",
      ]);
    });

    test("on a prayer", () => {
      const files = content();
      delete (files.prayers["prayers/hanafi.json"] as Loose).prayers[0].source;

      expect(validateContent(files)).toEqual([
        "prayers/hanafi.json prayers[0].source: missing",
      ]);
    });

    test("on a guide", () => {
      const files = content();
      delete (files.guides["guides/hanafi.json"] as Loose).guides[0].source;

      expect(validateContent(files)).toEqual([
        "guides/hanafi.json guides[0].source: missing",
      ]);
    });

    test("without its name, link or reference", () => {
      const files = content();
      const source = (files.lines["lines.json"][0] as Loose).source;
      delete source.name;
      delete source.url;
      source.reference = " ";

      expect(validateContent(files)).toEqual([
        "lines.json [0].source.name: missing",
        "lines.json [0].source.url: missing",
        expect.stringMatching(/^lines\.json \[0\]\.source\.reference: /),
      ]);
    });

    test("with a link that isn't https", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).source.url = "http://example.org";

      expect(validateContent(files)).toEqual([
        expect.stringMatching(/^lines\.json \[0\]\.source\.url: /),
      ]);
    });

    test("of a text with a source of its own", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).meaning.source = {
        type: "scholarly",
        name: "A translation",
        reference: "1:1",
      };

      expect(validateContent(files)).toEqual([
        "lines.json [0].meaning.source.url: missing",
      ]);
    });

    test("a hadith's grading", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).source.type = "hadith";

      expect(validateContent(files)).toEqual([
        "lines.json [0].grading: a line from a hadith needs its grading",
      ]);
    });

    test("but a grading on a line that isn't a hadith", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).grading = {
        grade: "sahih",
        by: "A scholar",
      };

      expect(validateContent(files)).toEqual([
        "lines.json [0].grading: only a line from a hadith has a grading",
      ]);
    });
  });

  describe("an unknown line id", () => {
    test("in a prayer", () => {
      const files = content();
      (
        files.prayers["prayers/hanafi.json"] as Loose
      ).parts[0].steps[1].lines[0].line = "third";

      expect(validateContent(files)).toEqual([
        'prayers/hanafi.json parts[0].steps[1].lines[0].line: unknown line "third"',
      ]);
    });

    test("in a guide", () => {
      const files = content();
      (
        files.guides["guides/hanafi.json"] as Loose
      ).guides[0].steps[0].lines[0].line = "third";

      expect(validateContent(files)).toEqual([
        'guides/hanafi.json guides[0].steps[0].lines[0].line: unknown line "third"',
      ]);
    });

    test("isn't reported for a line that has other problems", () => {
      const files = content();
      delete (files.lines["lines.json"][0] as Loose).meaning;

      expect(validateContent(files)).toEqual([
        "lines.json [0].meaning: missing",
      ]);
    });

    test("isn't reported for a line in another file", () => {
      const files = content();
      const [first, second] = files.lines["lines.json"];
      files.lines = { "lines/a.json": [first], "lines/b.json": [second] };

      expect(validateContent(files)).toEqual([]);
    });
  });

  describe("a duplicate id", () => {
    test("of a line, in the same file", () => {
      const files = content();
      files.lines["lines.json"].push(line("first"));

      expect(validateContent(files)).toEqual([
        'lines.json [2].id: duplicate id "first", also at lines.json [0].id',
      ]);
    });

    test("of a line, in another file", () => {
      const files = content();
      files.lines = {
        ...files.lines,
        "lines/more.json": [line("second")],
      };

      expect(validateContent(files)).toEqual([
        'lines/more.json [0].id: duplicate id "second", also at lines.json [1].id',
      ]);
    });

    test("of a prayer", () => {
      const files = content();
      const file = files.prayers["prayers/hanafi.json"] as PrayersFile;
      file.prayers.push({ ...file.prayers[0] });

      expect(validateContent(files)).toEqual([
        'prayers/hanafi.json prayers[1].id: duplicate id "fajr", also at prayers/hanafi.json prayers[0].id',
      ]);
    });

    test("of a step in the same part", () => {
      const files = content();
      const file = files.prayers["prayers/hanafi.json"] as PrayersFile;
      file.parts[0].steps[1].id = "opening";

      expect(validateContent(files)).toEqual([
        'prayers/hanafi.json parts[0].steps[1].id: duplicate id "opening", also at prayers/hanafi.json parts[0].steps[0].id',
      ]);
    });

    test("but not of a step in another prayer", () => {
      const files = content();
      const file = files.prayers["prayers/hanafi.json"] as PrayersFile;
      file.prayers.push({ ...file.prayers[0], id: "another" });

      expect(validateContent(files)).toEqual([]);
    });

    test("of a guide", () => {
      const files = content();
      const file = files.guides["guides/hanafi.json"] as GuidesFile;
      file.guides.push({ ...file.guides[0] });

      expect(validateContent(files)).toEqual([
        'guides/hanafi.json guides[1].id: duplicate id "wudu", also at guides/hanafi.json guides[0].id',
      ]);
    });

    test("of a step in the same guide", () => {
      const files = content();
      const file = files.guides["guides/hanafi.json"] as GuidesFile;
      file.guides[0].steps.push({ ...file.guides[0].steps[0] });

      expect(validateContent(files)).toEqual([
        'guides/hanafi.json guides[0].steps[1].id: duplicate id "intention", also at guides/hanafi.json guides[0].steps[0].id',
      ]);
    });
  });

  describe("an invalid status", () => {
    test("that isn't draft or reviewed", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).arabic.status = "approved";

      expect(validateContent(files)).toEqual([
        expect.stringMatching(
          /^lines\.json \[0\]\.arabic\.status: .*"draft"\|"reviewed"/,
        ),
      ]);
    });

    test("that is missing", () => {
      const files = content();
      delete (files.prayers["prayers/hanafi.json"] as Loose).parts[0].steps[0]
        .instruction.status;

      expect(validateContent(files)).toEqual([
        "prayers/hanafi.json parts[0].steps[0].instruction.status: missing",
      ]);
    });

    test("reviewed without saying who reviewed it and when", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).transliteration.status =
        "reviewed";

      expect(validateContent(files)).toEqual([
        "lines.json [0].transliteration.reviewedBy: a reviewed text needs reviewedBy and reviewedOn",
        "lines.json [0].transliteration.reviewedOn: a reviewed text needs reviewedBy and reviewedOn",
      ]);
    });

    test("a draft that names a reviewer", () => {
      const files = content();
      (
        files.guides["guides/hanafi.json"] as Loose
      ).guides[0].steps[0].instruction.reviewedBy = "A reviewer";

      expect(validateContent(files)).toEqual([
        "guides/hanafi.json guides[0].steps[0].instruction.status: a draft has no reviewedBy or reviewedOn",
      ]);
    });

    test("reviewed, with who and when, is valid", () => {
      const files = content();
      (files.lines["lines.json"][0] as Loose).arabic = {
        text: "(Arabic)",
        status: "reviewed",
        reviewedBy: "A reviewer",
        reviewedOn: "2027-01-15",
      };

      expect(validateContent(files)).toEqual([]);
    });
  });

  describe("a school", () => {
    test("that doesn't match the file's name", () => {
      const files = content();
      files.prayers = { "prayers/shafii.json": prayers() };

      expect(validateContent(files)).toEqual([
        `prayers/shafii.json school: "hanafi" doesn't match the file's name`,
      ]);
    });

    test("that the app doesn't know", () => {
      const files = content();
      (files.guides["guides/hanafi.json"] as Loose).school = "unknown";

      expect(validateContent(files)).toEqual([
        expect.stringMatching(/^guides\/hanafi\.json school: /),
      ]);
    });
  });

  test("an unknown field, such as a misspelt one", () => {
    const files = content();
    const first = files.lines["lines.json"][0] as Loose;
    first.soruce = first.source;
    delete first.source;

    expect(validateContent(files)).toEqual([
      "lines.json [0].source: missing",
      'lines.json [0]: unknown field "soruce"',
    ]);
  });

  test("a part can be in the closing, and a guide step can have a count", () => {
    const files = content();
    (
      files.prayers["prayers/hanafi.json"] as PrayersFile
    ).prayers[0].parts[1].rakah = "closing";
    const step = (files.guides["guides/hanafi.json"] as GuidesFile).guides[0]
      .steps[0];
    step.times = 3;

    expect(validateContent(files)).toEqual([]);

    step.times = 0;

    expect(validateContent(files)).toEqual([
      expect.stringMatching(/steps\[0\]\.times: /),
    ]);
  });

  test("a part's rakah, and a step's position and repeat count", () => {
    const files = content();
    const file = files.prayers["prayers/hanafi.json"] as Loose;
    file.prayers[0].parts[0].rakah = 0;
    file.parts[0].steps[0].position = "lying";
    file.parts[0].steps[0].lines[0].repeat = 1.5;

    expect(validateContent(files)).toEqual([
      expect.stringMatching(/ parts\[0\]\.steps\[0\]\.position: /),
      expect.stringMatching(/ parts\[0\]\.steps\[0\]\.lines\[0\]\.repeat: /),
      expect.stringMatching(/ prayers\[0\]\.parts\[0\]\.rakah: /),
    ]);
  });

  describe("the parts of a prayer", () => {
    const withFile = (change: (file: PrayersFile) => void) => {
      const files = content();
      change(files.prayers["prayers/hanafi.json"] as PrayersFile);
      return validateContent(files);
    };

    test("one that doesn't exist", () => {
      expect(
        withFile((file) => {
          file.prayers[0].parts[1].part = "missing";
        }),
      ).toEqual([
        'prayers/hanafi.json prayers[0].parts[1].part: unknown part "missing"',
      ]);
    });

    test("one that no prayer uses", () => {
      expect(
        withFile((file) => {
          file.parts.push({ ...file.parts[0], id: "spare" });
        }),
      ).toEqual(['prayers/hanafi.json parts[1].id: no prayer uses "spare"']);
    });

    test("two with the same id", () => {
      expect(
        withFile((file) => {
          file.parts.push(file.parts[0]);
        }),
      ).toEqual([
        'prayers/hanafi.json parts[1].id: duplicate id "standing-part", also at prayers/hanafi.json parts[0].id',
      ]);
    });

    test("one used twice in the same rakah", () => {
      const problems = withFile((file) => {
        file.prayers[0].parts[1].rakah = 1;
      });

      expect(problems).toHaveLength(2);
      expect(problems[0]).toBe(
        'prayers/hanafi.json prayers[0].parts[1]: duplicate id "rakah-1-opening", also at prayers/hanafi.json prayers[0].parts[0]',
      );
    });
  });
});
