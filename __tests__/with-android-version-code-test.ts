import app from "../app.json";
import packageJson from "../package.json";
import withAndroidVersionCode, {
  versionCode,
} from "../plugins/with-android-version-code";

describe("versionCode", () => {
  test.each([
    ["0.1.0", 100],
    ["0.1.1", 101],
    ["0.2.0", 200],
    ["1.0.0", 10000],
    ["12.34.56", 123456],
  ])("%s is %i", (version, code) => {
    expect(versionCode(version)).toBe(code);
  });

  test.each([undefined, "", "1.0", "0.0.0", "1.0.0-beta", "1.100.0"])(
    "refuses %s",
    (version) => {
      expect(() => versionCode(version)).toThrow(/with-android-version-code/);
    },
  );
});

test("the plugin sets it from the version, keeping the rest", () => {
  const config = { version: "0.2.0", android: { package: "(package)" } };

  expect(withAndroidVersionCode(config).android).toEqual({
    package: "(package)",
    versionCode: 200,
  });
});

test("app.json and package.json have the same version", () => {
  expect(app.expo.version).toBe(packageJson.version);
});
