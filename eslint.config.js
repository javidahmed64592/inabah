// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintPluginPrettierRecommended = require("eslint-plugin-prettier/recommended");

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    // These run in Node, from npm scripts, Metro and the Android build.
    files: ["scripts/**/*.js", "metro.config.js"],
    languageOptions: { globals: { __dirname: "readonly" } },
  },
  {
    ignores: [
      "dist/*",
      "coverage/*",
      ".expo/*",
      // Another tool's files on the owner's computer, ignored by git.
      ".github/modernize/*",
      "expo-env.d.ts",
      "android/*",
      "ios/*",
    ],
  },
]);
