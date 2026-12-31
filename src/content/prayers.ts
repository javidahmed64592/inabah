import { contentFiles } from "./index";
import type { Line, Prayer, PrayersFile } from "./schema";
import type { School } from "./schools";

// Checked against the schema in CI (validate.ts), so the types hold.
const files = Object.values(contentFiles.prayers) as PrayersFile[];
const lines = new Map(
  (Object.values(contentFiles.lines).flat() as Line[]).map((line) => [
    line.id,
    line,
  ]),
);

/** A school's prayer, such as `two-rakah`, or undefined if it has none. */
export function findPrayer(school: School, id: string): Prayer | undefined {
  return files
    .find((file) => file.school === school)
    ?.prayers.find((prayer) => prayer.id === id);
}

/** The line with this id. CI checks that every line a step uses exists. */
export function findLine(id: string): Line {
  const line = lines.get(id);
  if (line == null) throw new Error(`There is no line "${id}".`);
  return line;
}
