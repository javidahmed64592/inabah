// The Qur'an needs no named reviewer only because these tests show that it
// and its translation match their sources exactly. Never skip or loosen them.

import { readFileSync } from "node:fs";

import {
  findSurah,
  quranSources,
  SURAH_COUNT,
  type Surah,
} from "@/content/quran";

import { findChangedTexts, parseSource } from "../scripts/build-quran";

const surahs = Array.from({ length: SURAH_COUNT }, (_, index) =>
  findSurah(index + 1)!,
);

/** The verses of a source file, as `surah|ayah|text` lines, untouched. */
function sourceLines(file: string) {
  return readFileSync(`test-utils/tanzil/${file}`, "utf8").split("\n#")[0];
}

/** What the app shows, written as the source files are. */
function asLines(text: (surah: Surah, index: number) => string) {
  const lines = surahs.flatMap((surah) =>
    surah.verses.map(
      (verse, index) => `${verse.surah}|${verse.ayah}|${text(surah, index)}`,
    ),
  );
  return lines.join("\n");
}

test("has all 114 surahs and 6,236 verses", () => {
  expect(surahs.map((surah) => surah.number)).toEqual(
    Array.from({ length: 114 }, (_, index) => index + 1),
  );
  expect(surahs.flatMap((surah) => surah.verses)).toHaveLength(6236);
});

test("the Arabic matches Tanzil's file character by character", () => {
  const shown = asLines(({ bismillah, verses }, index) =>
    index === 0 && bismillah != null
      ? `${bismillah} ${verses[0].arabic}`
      : verses[index].arabic,
  );

  // Not toBe(): its message would print both texts in full.
  expect(shown === sourceLines("quran-uthmani.txt").trimEnd()).toBe(true);
});

test("the translation matches its file character by character", () => {
  const shown = asLines(({ verses }, index) => verses[index].translation);

  expect(shown === sourceLines("en.pickthall.txt").trimEnd()).toBe(true);
});

test("the Bismillah is on its own, except in surahs 1 and 9", () => {
  const first = surahs[0].verses[0].arabic;
  const shadda = /\u0651/;

  for (const { number, bismillah, verses } of surahs) {
    if (number === 1 || number === 9) {
      expect(bismillah).toBeNull();
      continue;
    }
    // Before surahs 95 and 97 its first letter also has a shadda.
    const expected = [95, 97].includes(number)
      ? bismillah?.replace(shadda, "")
      : bismillah;
    expect(expected).toBe(first);
    expect(verses[0].arabic).not.toBe("");
  }
});

test("there is no surah 0 or 115", () => {
  expect(findSurah(0)).toBeNull();
  expect(findSurah(115)).toBeNull();
});

test("the files in the app are the ones made from the sources", () => {
  expect(findChangedTexts()).toEqual([]);
});

test("the versions credited are the ones in the source files", () => {
  const arabic = readFileSync("test-utils/tanzil/quran-uthmani.txt", "utf8");
  const translation = readFileSync(
    "test-utils/tanzil/en.pickthall.txt",
    "utf8",
  );

  expect(arabic).toContain(
    `${quranSources.arabic.name} (${quranSources.arabic.version})`,
  );
  expect(translation).toContain(`Name: ${quranSources.translation.name}\n`);
  expect(translation).toContain(
    `Last Update: ${quranSources.translation.version}\n`,
  );
  for (const { credit, version } of Object.values(quranSources)) {
    expect(credit).toContain(version);
  }
});

describe("parseSource", () => {
  test("keeps the notice and groups the verses by surah", () => {
    expect(parseSource("1|1|(a)\n1|2|(b)\n2|1|(c)\n\n# Notice\n")).toEqual({
      notice: ["# Notice"],
      surahs: [["(a)", "(b)"], ["(c)"]],
    });
  });

  test("stops at a missing verse or a line it can't read", () => {
    expect(() => parseSource("1|1|(a)\n1|3|(c)")).toThrow(
      "1:3 is out of order",
    );
    expect(() => parseSource("1|1|(a)\n(b)")).toThrow("Not a verse");
  });
});
