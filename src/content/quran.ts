import quranSources from "./quran/sources.json";
import type { QuranText } from "./schema";

/** The Arabic's and the translation's credit, version and address. */
export { quranSources };

export type Verse = {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
};

export type Surah = {
  number: number;
  /**
   * The Bismillah to show on its own line before the first verse. Null for
   * Al-Fatihah, where it is the first verse, and At-Tawbah, which has none.
   */
  bismillah: string | null;
  verses: Verse[];
};

export const SURAH_COUNT = 114;

/** Each is read the first time it's needed: most launches don't need them. */
const arabicText = () => require("./quran/arabic.json") as QuranText;
const translationText = () => require("./quran/translation.json") as QuranText;

const AL_FATIHAH = 1;
const AT_TAWBAH = 9;
const BISMILLAH_WORDS = 4;

/**
 * A surah with its translation, or null if there is no such surah.
 *
 * Tanzil's file puts the Bismillah at the start of a surah's first verse. It
 * is taken from there, not from 1:1, since it is written slightly
 * differently before surahs 95 and 97.
 */
export function findSurah(number: number): Surah | null {
  const arabic = arabicText().surahs[number - 1];
  const translation = translationText().surahs[number - 1];
  if (arabic == null || translation == null) return null;

  let bismillah: string | null = null;
  let first = arabic[0];
  if (number !== AL_FATIHAH && number !== AT_TAWBAH) {
    const words = first.split(" ");
    bismillah = words.slice(0, BISMILLAH_WORDS).join(" ");
    first = words.slice(BISMILLAH_WORDS).join(" ");
  }
  return {
    number,
    bismillah,
    verses: arabic.map((text, index) => ({
      surah: number,
      ayah: index + 1,
      arabic: index === 0 ? first : text,
      translation: translation[index],
    })),
  };
}
