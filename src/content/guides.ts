import { contentFiles } from "./index";
import type { Guide, GuidesFile } from "./schema";
import type { School } from "./schools";

// Checked against the schema in CI (validate.ts), so the types hold.
const files = Object.values(contentFiles.guides) as GuidesFile[];

/** A school's guide, such as `wudu`, or undefined if it has none. */
export function findGuide(school: School, id: string): Guide | undefined {
  return files
    .find((file) => file.school === school)
    ?.guides.find((guide) => guide.id === id);
}
