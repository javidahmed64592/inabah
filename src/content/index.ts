// Every content file. A new file must be added here, or the app won't see it
// and CI fails (__tests__/content-files-test.ts checks every JSON file in
// this folder, apart from samples/, is listed).

import hanafiGuides from "./guides/hanafi.json";
import lines from "./lines.json";
import hanafiPrayers from "./prayers/hanafi.json";

/** Each file by its path in `src/content/`, as read from JSON. */
export const contentFiles = {
  lines: { "lines.json": lines },
  prayers: { "prayers/hanafi.json": hanafiPrayers },
  guides: { "guides/hanafi.json": hanafiGuides },
};
