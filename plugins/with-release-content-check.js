// Makes every Android release build check first that no content is still
// marked draft (scripts/check-release-content.js), and fail with a list of
// the drafts if any is. A test build (`-PinabahTestBuild`, which
// `npm run build:apk` passes) may contain drafts, and labels them instead.
//
// Content that the build leaves out, which is Learn to Pray for now, isn't
// checked (scripts/learn-to-pray.js).
//
// The check runs before `preReleaseBuild`, the first task of a release build,
// so a blocked build stops before anything is compiled or packaged.
const { withAppBuildGradle } = require("expo/config-plugins");

const MARKER = "// inabah: release content check";

const CHECK = `
${MARKER}
// A public release can't contain content still marked draft; a test build
// (-PinabahTestBuild) may. Added by plugins/with-release-content-check.js.
def inabahCheckReleaseContent = tasks.register("inabahCheckReleaseContent", Exec) {
    description = "Fails if any content is still marked draft."
    workingDir = rootProject.projectDir.parentFile
    commandLine "node", "scripts/check-release-content.js"
}
def inabahTestBuild = project.hasProperty("inabahTestBuild")
tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    if (!inabahTestBuild) {
        dependsOn(inabahCheckReleaseContent)
    }
}
// Bundle the app again when this changes, or a public release could reuse the
// bundle of a test build, which has Learn to Pray.
tasks.matching { it.name == "createBundleReleaseJsAndAssets" }.configureEach {
    inputs.property("inabahLeaveOutLearnToPray", providers.environmentVariable("EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY").orElse(""))
}
`;

function addReleaseContentCheck(buildGradle) {
  if (buildGradle.includes(MARKER)) {
    return buildGradle;
  }
  if (!/^android \{$/m.test(buildGradle)) {
    throw new Error(
      "with-release-content-check: android/app/build.gradle no longer has an `android {` block. Update the plugin for this Expo SDK.",
    );
  }
  return `${buildGradle.trimEnd()}\n${CHECK}`;
}

module.exports = function withReleaseContentCheck(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    gradleConfig.modResults.contents = addReleaseContentCheck(
      gradleConfig.modResults.contents,
    );
    return gradleConfig;
  });
};

module.exports.addReleaseContentCheck = addReleaseContentCheck;
