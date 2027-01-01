// Checks the prayer and wudu content against the plan: which lines there
// are, and the order, positions and repeat counts of the steps. The words
// themselves are only in the content files, never repeated here.

import { readFileSync } from "node:fs";

import { contentFiles } from "@/content";
import { findPrayers, rakahCount } from "@/content/prayers";
import type { GuidesFile, Line, PrayerStep } from "@/content/schema";

const lines = contentFiles.lines["lines.json"] as Line[];
const prayers = findPrayers("hanafi");
const { guides } = contentFiles.guides["guides/hanafi.json"] as GuidesFile;

const byId = (id: string) => lines.find((line) => line.id === id)!;

const verses = (surah: number, count: number) =>
  Array.from({ length: count }, (_, i) => `quran-${surah}-${i + 1}`);

const fatihah = verses(1, 7);
const kawthar = verses(108, 3);
const ikhlas = verses(112, 4);
const quran = [...fatihah, ...kawthar, ...ikhlas];

describe("the Qur'an passages", () => {
  test("are Al-Fatihah, Al-Kawthar and Al-Ikhlas, credited to Tanzil and Pickthall", () => {
    const passages = lines.filter((line) => line.source.type === "quran");

    expect(passages.map((line) => line.id)).toEqual(quran);
    for (const line of passages) {
      const reference = line.id.replace("quran-", "").replace("-", ":");
      expect(line.source).toMatchObject({
        name: "Tanzil Quran Text (Uthmani, Version 1.1)",
        url: "https://tanzil.net",
        reference,
      });
      expect(line.meaning.source?.name).toMatch(/Pickthall \(1930\)/);
      expect(line.meaning.source?.reference).toBe(reference);
      expect(line.transliteration.status).toBe("draft");
    }
  });

  test("keep the Bismillah as its own line, not inside another verse", () => {
    const bismillah = byId("quran-1-1").arabic.text;

    for (const id of quran.slice(1)) {
      expect(byId(id).arabic.text).not.toContain(bismillah);
    }
  });

  // Tanzil's own file, saved unchanged from https://tanzil.net/download
  // (Uthmani, "Text (with aya numbers)", with the page's default options).
  test("match Tanzil's file character by character", () => {
    const verseText = new Map(
      readFileSync("test-utils/tanzil/quran-uthmani.txt", "utf8")
        .split("\n")
        .map((row) => row.split("|"))
        .filter((parts) => parts.length === 3)
        .map(([surah, ayah, text]) => [`quran-${surah}-${ayah}`, text]),
    );
    expect(verseText.size).toBe(6236);
    const bismillah = verseText.get("quran-1-1")!;
    for (const id of quran) {
      let expected = verseText.get(id)!;
      // The file puts the Bismillah at the start of a surah's first verse.
      if (id !== "quran-1-1" && expected.startsWith(`${bismillah} `)) {
        expected = expected.slice(bismillah.length + 1);
      }
      expect(byId(id).arabic.text).toBe(expected);
    }
  });
});

test("the other words of the prayer name their hadith, link and grading", () => {
  const words = lines.filter((line) => line.source.type === "hadith");

  expect(
    words.map((line) => [line.id, line.source.reference, line.grading?.grade]),
  ).toEqual([
    ["takbir", "Sunan Abi Dawud 832", "Hasan"],
    ["ruku", "Sunan Abi Dawud 871", "Sahih"],
    ["rising", "Sahih al-Bukhari 796", "Sahih"],
    ["praise", "Sahih al-Bukhari 789", "Sahih"],
    ["sujud", "Sunan Abi Dawud 871", "Sahih"],
    ["forgiveness", "Sunan Ibn Majah 897", "Sahih"],
    ["tashahhud-1", "Sahih al-Bukhari 831", "Sahih"],
    ["tashahhud-2", "Sahih al-Bukhari 831", "Sahih"],
    ["tashahhud-3", "Sahih al-Bukhari 831", "Sahih"],
    ["tashahhud-4", "Sahih al-Bukhari 831", "Sahih"],
    ["blessings-1", "Sahih al-Bukhari 3370", "Sahih"],
    ["blessings-2", "Sahih al-Bukhari 3370", "Sahih"],
    ["blessings-3", "Sahih al-Bukhari 3370", "Sahih"],
    ["blessings-4", "Sahih al-Bukhari 3370", "Sahih"],
    ["blessings-5", "Sahih al-Bukhari 3370", "Sahih"],
    ["salam", "Sunan Abi Dawud 996", "Sahih"],
    ["thana", "Sunan Abi Dawud 775", "Sahih"],
    ["refuge", "Sahih al-Bukhari 6115", "Sahih"],
    ["ameen", "Sahih al-Bukhari 780", "Sahih"],
    ["dua-1", "Sahih al-Bukhari 834", "Sahih"],
    ["dua-2", "Sahih al-Bukhari 834", "Sahih"],
    ["learning-1", "Sunan Abi Dawud 832", "Hasan"],
    ["learning-2", "Sunan Abi Dawud 832", "Hasan"],
    ["learning-3", "Sunan Abi Dawud 832", "Hasan"],
    ["learning-4", "Sunan Abi Dawud 832", "Hasan"],
    ["learning-5", "Sunan Abi Dawud 832", "Hasan"],
  ]);
  for (const line of words) {
    const [, book, number] = line.source.reference.match(/^(.*) (\d+)$/)!;
    const page = {
      "Sahih al-Bukhari": "bukhari",
      "Sunan Abi Dawud": "abudawud",
      "Sunan Ibn Majah": "ibnmajah",
    }[book];
    expect(line.source.url).toBe(`https://sunnah.com/${page}:${number}`);
    expect(line.transliteration.status).toBe("draft");
    expect(line.meaning.status).toBe("draft");
  }
});

describe("the prayers", () => {
  // A line, how many times it is said, and when.
  type Use = [line: string, repeat?: number, cue?: string];
  const once = (ids: string[]): Use[] => ids.map((id) => [id]);
  const bow: Use[] = [
    ["takbir", 1, "as you bow"],
    ["ruku", 3, "while bowing"],
  ];
  const rise: Use[] = [
    ["rising", 1, "as you rise"],
    ["praise", 1, "once standing"],
  ];
  const prostrate: Use[] = [
    ["takbir", 1, "as you go down"],
    ["sujud", 3, "while prostrating"],
  ];
  const sit: Use[] = [
    ["takbir", 1, "as you sit up"],
    ["forgiveness", 2, "while sitting"],
  ];
  const quietFatihah: Use[] = [
    ["quran-1-1", 1, "quietly"],
    ...once(fatihah.slice(1)),
    ["ameen", 1, "quietly"],
  ];
  const tashahhud = [1, 2, 3, 4].map((n) => `tashahhud-${n}`);
  const blessings = [1, 2, 3, 4, 5, 3].map((n) => `blessings-${n}`);

  type Step = [PrayerStep["rakah"], string, string, Use[]];
  const bowAndProstrate = (rakah: number): Step[] => [
    [rakah, "Bow", "bowing", bow],
    [rakah, "Stand up from bowing", "standing", rise],
    [rakah, "First prostration", "prostrating", prostrate],
    [rakah, "Sit between prostrations", "sitting", sit],
    [rakah, "Second prostration", "prostrating", prostrate],
  ];
  const standAndRecite = (rakah: number): Step => [
    rakah,
    "Stand and recite Al-Fatihah",
    "standing-hands-folded",
    [["takbir", 1, "as you stand up"], ...quietFatihah],
  ];
  const firstTwo: Step[] = [
    [
      1,
      "Begin the prayer",
      "standing-hands-raised",
      [["takbir", 1, "as you raise your hands"]],
    ],
    [
      1,
      "Opening supplication",
      "standing-hands-folded",
      [
        ["thana", 1, "quietly"],
        ["refuge", 1, "quietly"],
      ],
    ],
    [1, "Recite Al-Fatihah", "standing-hands-folded", quietFatihah],
    [
      1,
      "Recite a short surah",
      "standing-hands-folded",
      once(["quran-1-1", ...kawthar]),
    ],
    ...bowAndProstrate(1),
    standAndRecite(2),
    [
      2,
      "Recite a short surah",
      "standing-hands-folded",
      once(["quran-1-1", ...ikhlas]),
    ],
    ...bowAndProstrate(2),
  ];
  // Only in prayers of three or four rakahs: the tashahhud without the
  // blessings, then rakahs with Al-Fatihah and no surah.
  const firstSitting: Step = [
    2,
    "Sit for the first tashahhud",
    "sitting",
    [["takbir", 1, "as you sit up"], ...once(tashahhud)],
  ];
  const laterRakah = (rakah: number): Step[] => [
    standAndRecite(rakah),
    ...bowAndProstrate(rakah),
  ];
  const closing: Step[] = [
    [
      "closing",
      "Sit for the tashahhud",
      "sitting",
      [["takbir", 1, "as you sit up"], ...once(tashahhud)],
    ],
    ["closing", "Send blessings on the Prophet ﷺ", "sitting", once(blessings)],
    ["closing", "Make a short dua", "sitting", once(["dua-1", "dua-2"])],
    ["closing", "Salam to the right", "sitting-head-right", once(["salam"])],
    ["closing", "Salam to the left", "sitting-head-left", once(["salam"])],
  ];

  const four = [
    ...firstTwo,
    firstSitting,
    ...laterRakah(3),
    ...laterRakah(4),
    ...closing,
  ];
  const expected: [id: string, rakahs: number, steps: Step[]][] = [
    ["fajr", 2, [...firstTwo, ...closing]],
    ["dhuhr", 4, four],
    ["asr", 4, four],
    ["maghrib", 3, [...firstTwo, firstSitting, ...laterRakah(3), ...closing]],
    ["isha", 4, four],
  ];

  test("are the five daily prayers, in order", () => {
    expect(prayers.map(({ id }) => id)).toEqual(expected.map(([id]) => id));
  });

  test.each(expected)(
    "%s has %i rakahs, with every step in order",
    (id, rakahs, expectedSteps) => {
      const prayer = prayers.find((item) => item.id === id)!;

      expect(rakahCount(prayer)).toBe(rakahs);
      expect(
        prayer.steps.map((step) => [
          step.rakah,
          step.title,
          step.position,
          step.lines.map(({ line, repeat = 1, cue }) => [
            line,
            repeat,
            cue?.text,
          ]),
        ]),
      ).toEqual(
        expectedSteps.map(([rakah, title, position, uses]) => [
          rakah,
          title,
          position,
          uses.map(([line, repeat = 1, cue]) => [line, repeat, cue]),
        ]),
      );
      // One sitting for the tashahhud at the end, and one after the second
      // rakah of a longer prayer.
      const sittings = prayer.steps.filter((step) =>
        step.lines.some(({ line }) => line === "tashahhud-1"),
      );
      expect(sittings.map((step) => step.rakah)).toEqual(
        rakahs > 2 ? [2, "closing"] : ["closing"],
      );
      expect(new Set(prayer.steps.map((step) => step.id)).size).toBe(
        prayer.steps.length,
      );
    },
  );

  // Isha has every part there is.
  const { steps } = prayers.find((prayer) => prayer.id === "isha")!;

  test("names a Hanafi source for each Hanafi detail", () => {
    const step = (id: string) => steps.find((s) => s.id === id)!;
    const texts = [
      ...[
        "rakah-1-opening",
        "rakah-1-fatihah",
        "rakah-2-tashahhud",
        "rakah-3-fatihah",
        "rakah-4-fatihah",
        "dua",
      ].map((id) => step(id).instruction),
      ...steps
        .flatMap((s) => s.lines.map(({ cue }) => cue))
        .filter((cue) => cue?.text === "quietly"),
    ];

    expect(texts).toHaveLength(16);
    for (const text of texts) {
      expect(text?.source?.type).toBe("scholarly");
    }
  });

  test("has every instruction and cue marked draft", () => {
    for (const step of steps) {
      expect(step.instruction.status).toBe("draft");
      for (const { cue } of step.lines) {
        if (cue != null) expect(cue.status).toBe("draft");
      }
    }
  });
});

test("the wudu guide has its six steps, with how many times each is done", () => {
  const wudu = guides.find((guide) => guide.id === "wudu")!;

  expect(wudu.source.url).toBe("https://sunnah.com/bukhari:159");
  expect(wudu.steps.map((step) => [step.id, step.times])).toEqual([
    ["hands", 3],
    ["mouth-and-nose", undefined],
    ["face", 3],
    ["forearms", 3],
    ["head", 1],
    ["feet", 3],
  ]);
  for (const step of wudu.steps) {
    expect(step.instruction.status).toBe("draft");
  }
});
