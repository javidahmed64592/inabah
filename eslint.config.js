// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintPluginPrettierRecommended = require("eslint-plugin-prettier/recommended");

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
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
