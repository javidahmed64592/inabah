import { addReleaseSigning } from "../plugins/with-android-release-signing";

// The parts of android/app/build.gradle that Expo SDK 58's prebuild generates
// and the plugin changes.
const generated = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}
`;

describe("addReleaseSigning", () => {
  test("adds a release signing config read from Gradle properties", () => {
    const result = addReleaseSigning(generated);

    expect(result).toContain(
      "storeFile file(findProperty('INABAH_UPLOAD_STORE_FILE'))",
    );
    expect(result).toContain(
      "keyAlias findProperty('INABAH_UPLOAD_KEY_ALIAS')",
    );
  });

  test("signs release builds with it only when the key is set", () => {
    const result = addReleaseSigning(generated);

    expect(result).toContain(
      "signingConfig findProperty('INABAH_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
    // Debug builds keep the debug key.
    expect(result).toMatch(
      /debug \{\n\s+signingConfig signingConfigs\.debug\n\s+\}/,
    );
  });

  test("changes nothing when run again", () => {
    const once = addReleaseSigning(generated);

    expect(addReleaseSigning(once)).toBe(once);
  });

  test("fails loudly when build.gradle has changed shape", () => {
    expect(() => addReleaseSigning("android {}\n")).toThrow(
      /Update the plugin for this Expo SDK/,
    );
  });
});
