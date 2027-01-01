// Makes src/content/quran/arabic.json and translation.json, the full Qur'an
// and its translation, from the source files in test-utils/tanzil/. Run it
// with `npm run build:quran` after replacing a source file, and commit the
// new files.
//
// The text is copied, never changed. The source files are checked against
// their hashes, so an accidental edit to one can't reach the app.
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SOURCES_DIR = path.join(ROOT, "test-utils", "tanzil");
const QURAN_DIR = path.join(ROOT, "src", "content", "quran");

/**
 * What each file in the app is made from. To use another translation, change
 * its entry here and in src/content/quran/sources.json.
 */
const TEXTS = {
  arabic: {
    file: "quran-uthmani.txt",
    sha256: "6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f",
  },
  translation: {
    file: "en.pickthall.txt",
    sha256: "4aabbfa9d96796f5a6b0217d2c39dce1a3084f772bf6f2650e37082a774e3cc7",
  },
};

/**
 * Splits a file of `surah|ayah|text` lines into the verses, by surah, and
 * the notice after them, which Tanzil's terms ask copies to keep.
 */
function parseSource(text) {
  const surahs = [];
  const notice = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("#")) notice.push(line);
    if (line === "" || line.startsWith("#")) continue;
    const match = /^(\d+)\|(\d+)\|(.+)$/.exec(line);
    if (match == null) throw new Error(`Not a verse: "${line}"`);
    const [, surah, ayah, verse] = match;
    if (Number(ayah) === 1) surahs.push([]);
    if (
      Number(surah) !== surahs.length ||
      Number(ayah) !== surahs[surahs.length - 1].length + 1
    ) {
      throw new Error(`Verse ${surah}:${ayah} is out of order`);
    }
    surahs[surahs.length - 1].push(verse);
  }
  return { notice, surahs };
}

/** The JSON of one of the app's files, made from its source file. */
function buildText(name) {
  const { file, sha256 } = TEXTS[name];
  const data = fs.readFileSync(path.join(SOURCES_DIR, file));
  const actual = createHash("sha256").update(data).digest("hex");
  if (actual !== sha256) throw new Error(`${file}: unexpected hash ${actual}`);
  const { notice, surahs } = parseSource(data.toString("utf8"));
  return `${JSON.stringify({ status: "verbatim", notice, surahs }, null, 1)}\n`;
}

/** The names of any of the app's files that differ from their source. */
function findChangedTexts(dir = QURAN_DIR) {
  return Object.keys(TEXTS)
    .map((name) => `${name}.json`)
    .filter(
      (file) =>
        fs.readFileSync(path.join(dir, file), "utf8") !==
        buildText(path.basename(file, ".json")),
    );
}

if (require.main === module) {
  for (const name of Object.keys(TEXTS)) {
    fs.writeFileSync(path.join(QURAN_DIR, `${name}.json`), buildText(name));
    console.log(`Wrote ${name}.json.`);
  }
}

module.exports = { findChangedTexts, parseSource };
