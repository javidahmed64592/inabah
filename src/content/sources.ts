import { contentFiles } from "./index";
import type {
  Grading,
  GuidesFile,
  Line,
  LineUse,
  PrayersFile,
  ReviewedText,
  Source,
} from "./schema";
import type { ContentFiles } from "./validate";
import { wordGroups } from "./word-groups";

export type ListedSource = {
  source: Source;
  /** The hadith's grading, if a line comes from it. */
  grading?: Grading;
  /** The parts of the app that use it, such as "Tashahhud" or "Wudu". */
  usedIn: string[];
};

export type ReviewProgress = {
  /** What kind of text, such as "Transliteration". */
  title: string;
  reviewed: number;
  total: number;
};

export type SourcesAndReview = {
  sources: ListedSource[];
  progress: ReviewProgress[];
  /** Everyone who has approved a text, each once. */
  reviewers: string[];
};

/**
 * Every source the content names, once each, and how much of the content has
 * been reviewed. It is all read from the content files, so it can't go out
 * of date.
 */
export function sourcesAndReview(
  // Checked against the schema in CI (validate.ts), so the types hold.
  files: ContentFiles = contentFiles,
): SourcesAndReview {
  const lines = Object.values(files.lines).flat() as Line[];
  const prayerFiles = Object.values(files.prayers) as PrayersFile[];
  const guideFiles = Object.values(files.guides) as GuidesFile[];

  // By address: Tanzil's text is one source, however many verses are used.
  const sources = new Map<string, ListedSource>();
  function add(source: Source, usedIn: string[], grading?: Grading) {
    const listed = sources.get(source.url) ?? { source, usedIn: [] };
    listed.grading ??= grading;
    listed.usedIn = [...new Set([...listed.usedIn, ...usedIn])];
    sources.set(source.url, listed);
  }

  // Where each line is said: its group of the prayer's words, or its guide.
  const places = new Map<string, string[]>();
  const addPlace = (id: string, title: string) =>
    places.set(id, [...(places.get(id) ?? []), title]);
  for (const { school } of prayerFiles) {
    for (const group of wordGroups(school)) {
      for (const id of group.lines) addPlace(id, group.title);
    }
  }
  for (const guide of guideFiles.flatMap((file) => file.guides)) {
    for (const { line } of guide.steps.flatMap((step) => step.lines)) {
      addPlace(line, guide.title);
    }
  }

  for (const line of lines) {
    const usedIn = places.get(line.id) ?? [];
    add(line.source, usedIn, line.grading);
    for (const text of [line.arabic, line.transliteration, line.meaning]) {
      if (text.source != null) add(text.source, usedIn);
    }
  }

  const instructions: ReviewedText[] = [];
  // The parts of the prayers, not the whole prayers, so that a text used in
  // several rakahs is counted once.
  const items = [
    ...prayerFiles.flatMap(({ parts, prayers }) =>
      parts.map(({ id, source, steps }) => ({
        titles: prayers
          .filter((prayer) => prayer.parts.some(({ part }) => part === id))
          .map((prayer) => prayer.title),
        source,
        steps,
      })),
    ),
    ...guideFiles
      .flatMap((file) => file.guides)
      .map(({ title, source, steps }) => ({ titles: [title], source, steps })),
  ];
  for (const { title, source } of prayerFiles.flatMap((f) => f.prayers)) {
    add(source, [title]);
  }
  for (const { titles, source, steps } of items) {
    add(source, titles);
    for (const step of steps) {
      const uses: LineUse[] = step.lines;
      const texts = [step.instruction, ...uses.flatMap(({ cue }) => cue ?? [])];
      for (const text of texts) {
        instructions.push(text);
        if (text.source != null) add(text.source, titles);
      }
    }
  }

  const kinds: [title: string, texts: ReviewedText[]][] = [
    ["Arabic", lines.map((line) => line.arabic)],
    ["Transliteration", lines.map((line) => line.transliteration)],
    ["English meaning", lines.map((line) => line.meaning)],
    ["Instructions", instructions],
  ];
  return {
    sources: [...sources.values()],
    progress: kinds.map(([title, texts]) => ({
      title,
      reviewed: texts.filter((text) => text.status === "reviewed").length,
      total: texts.length,
    })),
    reviewers: [
      ...new Set(
        kinds.flatMap(([, texts]) =>
          texts.flatMap((text) => text.reviewedBy ?? []),
        ),
      ),
    ],
  };
}
