// The app's usual test environment, plus setPhoneTimeZone(), which changes the
// time zone the test runs in. A test can't do that itself: Jest gives it a
// copy of process.env, and only the real one changes the time zone.
const NativeEnvironment = require("jest-expo/src/preset/nativeEnvironment");

const originalTimeZone = process.env.TZ;

function setTimeZone(timeZone) {
  if (timeZone === undefined) delete process.env.TZ;
  else process.env.TZ = timeZone;
}

module.exports = class TimeZoneEnvironment extends NativeEnvironment {
  async setup() {
    await super.setup();
    this.global.setPhoneTimeZone = setTimeZone;
  }

  async teardown() {
    setTimeZone(originalTimeZone);
    await super.teardown();
  }
};
