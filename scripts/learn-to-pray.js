// The files of Learn to Pray: its screens and its content, which hasn't been
// reviewed yet. A public release leaves them out by setting
// EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY=1 (`npm run build:release` does):
//
// - metro.config.js hides these files from the bundler, so their screens don't
//   exist in the app, and the build fails if any other code still needs them;
// - check-release-content.js then doesn't check their content for drafts;
// - src/release.ts tells the app, which hides what leads to them.
//
// Once Learn to Pray is reviewed, take the variable out of build:release.

/** Paths from the root of the repository. */
const learnToPrayFiles = [
  "src/app/(tabs)/index.tsx",
  "src/app/practice.tsx",
  "src/app/practice-options.tsx",
  "src/app/sources.tsx",
  "src/app/still-learning.tsx",
  "src/app/words.tsx",
  "src/app/wudu.tsx",
  // The developer screens send a release build to "/", which is Learn to Pray.
  "src/app/arabic-check.tsx",
  "src/app/figure-check.tsx",
  "src/app/storage-check.tsx",
  "src/content/guides/hanafi.json",
  "src/content/lines.json",
  "src/content/prayers/hanafi.json",
];

function leavesOutLearnToPray() {
  return process.env.EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY === "1";
}

module.exports = { learnToPrayFiles, leavesOutLearnToPray };
