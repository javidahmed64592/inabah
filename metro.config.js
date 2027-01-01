// https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const {
  learnToPrayFiles,
  leavesOutLearnToPray,
} = require("./scripts/learn-to-pray");

const config = getDefaultConfig(__dirname);

if (leavesOutLearnToPray()) {
  const escape = (text) => text.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&");
  config.resolver.blockList = [
    config.resolver.blockList ?? [],
    learnToPrayFiles.map(
      (file) => new RegExp(`^${escape(path.join(__dirname, file))}$`),
    ),
  ].flat();
}

module.exports = config;
