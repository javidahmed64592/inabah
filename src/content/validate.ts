// Checks the content files: their shape (from schema.ts), and what a schema
// can't see on its own: ids used twice, lines that don't exist, and files
// whose school doesn't match their name. Runs in CI; see
// __tests__/content-files-test.ts.

import type { z } from "zod";

import { stepId } from "./prayer-steps";
import {
  guidesFileSchema,
  linesFileSchema,
  prayersFileSchema,
  type LineUse,
} from "./schema";

/** Every content file, by its path in `src/content/`, as read from JSON. */
export type ContentFiles = {
  lines: Record<string, unknown>;
  prayers: Record<string, unknown>;
  guides: Record<string, unknown>;
};

type Path = readonly PropertyKey[];

/** Writes a path such as `prayers[0].steps[2].lines[0].line`. */
function formatPath(path: Path): string {
  return path
    .map((part, index) =>
      typeof part === "number"
        ? `[${part}]`
        : `${index > 0 ? "." : ""}${String(part)}`,
    )
    .join("");
}

/** Clearer messages than zod's for the most common mistakes. */
const errorMessages: z.core.$ZodErrorMap = (issue) => {
  if (
    issue.input === undefined &&
    (issue.code === "invalid_type" || issue.code === "invalid_value")
  ) {
    return "missing";
  }
  if (issue.code === "unrecognized_keys") {
    return `unknown field ${issue.keys.map((key) => `"${key}"`).join(", ")}`;
  }
  return undefined;
};

/** The file's name without its folder or `.json`, such as `hanafi`. */
function baseName(file: string): string {
  return file.replace(/^.*\//, "").replace(/\.json$/, "");
}

/**
 * Every problem with the content, one line each, starting with the file and
 * where in it. No problems means the content can be used.
 */
export function validateContent(files: ContentFiles): string[] {
  const problems: string[] = [];
  const report = (file: string, path: Path, message: string) => {
    const where = path.length > 0 ? ` ${formatPath(path)}` : "";
    problems.push(`${file}${where}: ${message}`);
  };

  function parse<T>(schema: z.ZodType<T>, file: string, data: unknown) {
    const result = schema.safeParse(data, { error: errorMessages });
    if (!result.success) {
      for (const issue of result.error.issues) {
        report(file, issue.path, issue.message);
      }
      return null;
    }
    return result.data;
  }

  /** Reports each id seen before, saying where it was first. */
  function checkUnique(
    seen: Map<string, string>,
    id: string,
    file: string,
    path: Path,
  ) {
    const first = seen.get(id);
    if (first != null) {
      report(file, path, `duplicate id "${id}", also at ${first}`);
    } else {
      seen.set(id, `${file} ${formatPath(path)}`);
    }
  }

  // Lines. Their ids are collected even from a file with other problems, so
  // a mistake in one line doesn't also make every use of it "unknown".
  const lineIds = new Map<string, string>();
  for (const [file, data] of Object.entries(files.lines)) {
    parse(linesFileSchema, file, data);
    if (!Array.isArray(data)) continue;
    data.forEach((line: unknown, index) => {
      const id = (line as { id?: unknown } | null)?.id;
      if (typeof id === "string") {
        checkUnique(lineIds, id, file, [index, "id"]);
      }
    });
  }

  function checkLineUses(file: string, path: Path, uses: LineUse[]) {
    uses.forEach((use, index) => {
      if (!lineIds.has(use.line)) {
        report(file, [...path, index, "line"], `unknown line "${use.line}"`);
      }
    });
  }

  function checkSchool(file: string, school: string, schoolFiles: Set<string>) {
    if (school !== baseName(file)) {
      report(file, ["school"], `"${school}" doesn't match the file's name`);
    }
    if (schoolFiles.has(school)) {
      report(file, ["school"], `another file is also for "${school}"`);
    }
    schoolFiles.add(school);
  }

  // Prayers, keyed by school: ids are unique within a school's file, and
  // step ids within their part, and within each prayer once put together.
  const prayerSchools = new Set<string>();
  for (const [file, data] of Object.entries(files.prayers)) {
    const parsed = parse(prayersFileSchema, file, data);
    if (parsed == null) continue;
    checkSchool(file, parsed.school, prayerSchools);
    const partIds = new Map<string, string>();
    parsed.parts.forEach((part, p) => {
      checkUnique(partIds, part.id, file, ["parts", p, "id"]);
      const stepIds = new Map<string, string>();
      part.steps.forEach((step, s) => {
        const path = ["parts", p, "steps", s];
        checkUnique(stepIds, step.id, file, [...path, "id"]);
        checkLineUses(file, [...path, "lines"], step.lines);
      });
    });
    const prayerIds = new Map<string, string>();
    const usedParts = new Set<string>();
    parsed.prayers.forEach((prayer, p) => {
      checkUnique(prayerIds, prayer.id, file, ["prayers", p, "id"]);
      const stepIds = new Map<string, string>();
      prayer.parts.forEach((use, u) => {
        const path = ["prayers", p, "parts", u];
        const part = parsed.parts.find(({ id }) => id === use.part);
        if (part == null) {
          report(file, [...path, "part"], `unknown part "${use.part}"`);
          return;
        }
        usedParts.add(part.id);
        for (const id of new Set(part.steps.map((step) => step.id))) {
          checkUnique(stepIds, stepId(use.rakah, id), file, path);
        }
      });
    });
    parsed.parts.forEach((part, p) => {
      if (!usedParts.has(part.id)) {
        report(file, ["parts", p, "id"], `no prayer uses "${part.id}"`);
      }
    });
  }

  // Guides, the same way.
  const guideSchools = new Set<string>();
  for (const [file, data] of Object.entries(files.guides)) {
    const parsed = parse(guidesFileSchema, file, data);
    if (parsed == null) continue;
    checkSchool(file, parsed.school, guideSchools);
    const guideIds = new Map<string, string>();
    parsed.guides.forEach((guide, g) => {
      checkUnique(guideIds, guide.id, file, ["guides", g, "id"]);
      const stepIds = new Map<string, string>();
      guide.steps.forEach((step, s) => {
        const path = ["guides", g, "steps", s];
        checkUnique(stepIds, step.id, file, [...path, "id"]);
        checkLineUses(file, [...path, "lines"], step.lines);
      });
    });
  }

  return problems;
}
