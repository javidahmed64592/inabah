// Fails if any content is still marked draft, listing each draft text. A
// public release runs this before it builds anything (see
// plugins/with-release-content-check.js); test builds skip it, and show a
// "Draft, not yet reviewed" label on each draft instead.
//
// The Qur'an and its translation need no reviewer, since they are copied from
// public, trusted sources, but only while they match those sources exactly:
// this fails if they don't.
//
// Run it with `npm run check:release-content`.
const fs = require("node:fs");
const path = require("node:path");

const { findChangedTexts } = require("./build-quran");

const CONTENT_DIR = path.join(__dirname, "..", "src", "content");

/** Writes a path such as `prayers[0].steps[2].instruction`. */
function formatPath(parts) {
  return parts
    .map((part, index) =>
      typeof part === "number" ? `[${part}]` : `${index > 0 ? "." : ""}${part}`,
    )
    .join("");
}

/**
 * Every text marked draft in the JSON files in `dir`, apart from `samples/`
 * (which only development builds load), as `file path (ids)`: the ids are
 * those of the items it is in, such as a prayer and its step.
 */
function findDrafts(dir = CONTENT_DIR) {
  const drafts = [];
  const files = fs
    .readdirSync(dir, { recursive: true })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => file.endsWith(".json") && !file.startsWith("samples/"))
    .sort();

  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    const visit = (value, parts, ids) => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => visit(item, [...parts, index], ids));
        return;
      }
      if (value == null || typeof value !== "object") return;
      if (value.status === "draft") {
        const within = ids.length > 0 ? ` (${ids.join(" › ")})` : "";
        drafts.push(`${file} ${formatPath(parts)}${within}`);
      }
      const inside = typeof value.id === "string" ? [...ids, value.id] : ids;
      for (const [key, child] of Object.entries(value)) {
        visit(child, [...parts, key], inside);
      }
    };
    visit(data, [], []);
  }
  return drafts;
}

if (require.main === module) {
  const changed = findChangedTexts();
  if (changed.length > 0) {
    console.error(
      `These files don't match their sources exactly: ${changed.join(", ")}. Run \`npm run build:quran\` to make them again.`,
    );
    process.exit(1);
  }
  const drafts = findDrafts();
  if (drafts.length > 0) {
    console.error(
      [
        `A public release can't contain content still marked draft. ${drafts.length} text${drafts.length === 1 ? " is" : "s are"} not reviewed yet:`,
        ...drafts.map((draft) => `  ${draft}`),
        "",
        "For a test build, which labels drafts instead, use `npm run build:apk`.",
      ].join("\n"),
    );
    process.exit(1);
  }
  console.log("No draft content: ready for a public release.");
}

module.exports = { findDrafts };
