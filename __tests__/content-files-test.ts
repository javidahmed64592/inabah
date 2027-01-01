// Checks the app's real content files. CI runs this as its own step,
// "Validate content" (`npm run validate:content`).

import { readdirSync, readFileSync } from "node:fs";

import { contentFiles } from "@/content";
import { quranSourcesSchema, quranTextSchema } from "@/content/schema";
import { validateContent } from "@/content/validate";

// Kept out of `contentFiles`, which the app reads whole when it starts.
const quranFiles = {
  "quran/arabic.json": quranTextSchema,
  "quran/sources.json": quranSourcesSchema,
  "quran/translation.json": quranTextSchema,
};

test("the content files have no problems", () => {
  expect(validateContent(contentFiles)).toEqual([]);
});

test.each(Object.entries(quranFiles))("%s has no problems", (file, schema) => {
  const data = JSON.parse(readFileSync(`src/content/${file}`, "utf8"));

  expect(schema.safeParse(data).error?.issues ?? []).toEqual([]);
});

test("every content file is listed in src/content/index.ts, or here", () => {
  const onDisk = readdirSync("src/content", { recursive: true })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".json") && !file.startsWith("samples/"))
    .sort();
  const listed = [
    ...Object.keys(contentFiles.lines),
    ...Object.keys(contentFiles.prayers),
    ...Object.keys(contentFiles.guides),
    ...Object.keys(quranFiles),
  ].sort();

  expect(listed).toEqual(onDisk);
});
