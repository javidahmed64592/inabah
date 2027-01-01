import { addReleaseContentCheck } from "../plugins/with-release-content-check";

// The start of android/app/build.gradle as Expo SDK 58's prebuild generates
// it; the check is added at the end.
const generated = `apply plugin: "com.android.application"

android {
    namespace 'io.github.javidahmed64592.inabah'
}
`;

describe("addReleaseContentCheck", () => {
  test("runs the check before every release build that isn't a test build", () => {
    const result = addReleaseContentCheck(generated);

    expect(result.startsWith(generated.trimEnd())).toBe(true);
    expect(result).toContain(
      'commandLine "node", "scripts/check-release-content.js"',
    );
    expect(result).toContain('it.name == "preReleaseBuild"');
    expect(result).toContain('project.hasProperty("inabahTestBuild")');
    expect(result).toContain("dependsOn(inabahCheckReleaseContent)");
  });

  test("bundles again when what is left out changes", () => {
    const result = addReleaseContentCheck(generated);

    expect(result).toContain('it.name == "createBundleReleaseJsAndAssets"');
    expect(result).toMatch(
      /inputs\.property\(.*"EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY"/,
    );
  });

  test("adds the check only once", () => {
    const once = addReleaseContentCheck(generated);

    expect(addReleaseContentCheck(once)).toBe(once);
  });

  test("throws if build.gradle no longer looks as expected", () => {
    expect(() => addReleaseContentCheck("plugins {}\n")).toThrow(
      /with-release-content-check/,
    );
  });
});
