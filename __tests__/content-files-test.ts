// Checks the app's real content files. CI runs this as its own step,
// "Validate content" (`npm run validate:content`).

import { readdirSync } from "node:fs";

import { contentFiles } from "@/content";
import { validateContent } from "@/content/validate";

test("the content files have no problems", () => {
  expect(validateContent(contentFiles)).toEqual([]);
});

test("every content file is listed in src/content/index.ts", () => {
  const onDisk = readdirSync("src/content", { recursive: true })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".json") && !file.startsWith("samples/"))
    .sort();
  const listed = [
    ...Object.keys(contentFiles.lines),
    ...Object.keys(contentFiles.prayers),
    ...Object.keys(contentFiles.guides),
  ].sort();

  expect(listed).toEqual(onDisk);
});
