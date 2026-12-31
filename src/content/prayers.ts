import { contentFiles } from "./index";
import { prayerSteps } from "./prayer-steps";
import type { Line, Prayer, PrayersFile } from "./schema";
import type { School } from "./schools";

// Checked against the schema in CI (validate.ts), so the types hold.
const files = Object.values(contentFiles.prayers) as PrayersFile[];
// Put together once, so a prayer's steps are always the same array.
const prayersBySchool = new Map<School, Prayer[]>(
  files.map(({ school, parts, prayers }) => [
    school,
    prayers.map(({ parts: uses, ...prayer }) => ({
      ...prayer,
      steps: prayerSteps(uses, parts),
    })),
  ]),
);
const lines = new Map(
  (Object.values(contentFiles.lines).flat() as Line[]).map((line) => [
    line.id,
    line,
  ]),
);

/** A school's prayers, in the order of the day. Empty if it has none yet. */
export function findPrayers(school: School): Prayer[] {
  return prayersBySchool.get(school) ?? [];
}

/** A school's prayer, such as `fajr`, or undefined if it has none. */
export function findPrayer(school: School, id: string): Prayer | undefined {
  return findPrayers(school).find((prayer) => prayer.id === id);
}

/** How many rakahs a prayer has. */
export function rakahCount({ steps }: Prayer): number {
  return Math.max(
    ...steps.map(({ rakah }) => (rakah === "closing" ? 0 : rakah)),
  );
}

/** The line with this id. CI checks that every line a step uses exists. */
export function findLine(id: string): Line {
  const line = lines.get(id);
  if (line == null) throw new Error(`There is no line "${id}".`);
  return line;
}
