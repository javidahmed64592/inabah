import { findPrayers } from "./prayers";
import type { School } from "./schools";

export type WordGroup = {
  title: string;
  /** The ids of its lines. */
  lines: string[];
};

const verses = (surah: number, count: number) =>
  Array.from({ length: count }, (_, i) => `quran-${surah}-${i + 1}`);
const parts = (id: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${id}-${i + 1}`);

// The words of the prayer, in groups to learn, roughly in the order they are
// said. A test checks that every line of every prayer is in one group.
const groups: WordGroup[] = [
  { title: "Before Al-Fatihah", lines: ["thana", "refuge"] },
  { title: "Al-Fatihah and Ameen", lines: [...verses(1, 7), "ameen"] },
  { title: "Al-Kawthar", lines: verses(108, 3) },
  { title: "Al-Ikhlas", lines: verses(112, 4) },
  {
    title: "Moving, bowing and prostrating",
    lines: ["takbir", "ruku", "rising", "praise", "sujud", "forgiveness"],
  },
  { title: "Tashahhud", lines: parts("tashahhud", 4) },
  { title: "Blessings on the Prophet ﷺ", lines: parts("blessings", 5) },
  { title: "Dua before the salam", lines: parts("dua", 2) },
  { title: "Salam", lines: ["salam"] },
];

/** The words of a school's prayers, each line once, in groups. */
export function wordGroups(school: School): WordGroup[] {
  const said = new Set(
    findPrayers(school).flatMap(({ steps }) =>
      steps.flatMap((step) => step.lines.map(({ line }) => line)),
    ),
  );
  return groups
    .map((group) => ({
      ...group,
      lines: group.lines.filter((id) => said.has(id)),
    }))
    .filter((group) => group.lines.length > 0);
}
