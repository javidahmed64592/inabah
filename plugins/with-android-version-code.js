// Works out Android's version code from the app's version in app.json, so that
// a new version is always a higher one: 0.1.0 is 100, 0.2.3 is 203 and 1.0.0
// is 10000. Android won't install an app over one with a higher code, and
// Google Play needs a new code for every upload.
function versionCode(version) {
  const match = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(version ?? "");
  const code = match
    ? Number(match[1]) * 10000 + Number(match[2]) * 100 + Number(match[3])
    : 0;
  if (code === 0) {
    throw new Error(
      `with-android-version-code: the version in app.json must be like 1.2.3, with no part after the first above 99, not "${version}".`,
    );
  }
  return code;
}

module.exports = function withAndroidVersionCode(config) {
  return {
    ...config,
    android: { ...config.android, versionCode: versionCode(config.version) },
  };
};

module.exports.versionCode = versionCode;
