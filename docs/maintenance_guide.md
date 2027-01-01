# Software Maintenance Guide

How to set up a development environment for Inabah, run the app on a phone, and check changes.
The [README](../README.md) is for the app's users, so technical details like these belong here: keep this guide up to date as the project changes.

Inabah is built with [Expo](https://docs.expo.dev/) (SDK 58), React Native and TypeScript.
There are two ways to run it on a phone while developing:

- **Expo Go**, an app from the store that loads the project straight from your computer over your home network. No build is needed, but it only has Expo's own native modules.
- **A development build**: Inabah's own version of Expo Go, built on your computer and installed over USB (see [Android Builds](#android-builds)). It works the same way, reloading as you save, and also has any native libraries the app adds. Use it once the app needs a native library that Expo Go lacks.

## Requirements

- [Node.js](https://nodejs.org/): 22.13 or later in the 22 series, 24.3 or later in the 24 series, or 26 and above. npm comes with it. CI uses the version in `.nvmrc` (24).
- [Git](https://git-scm.com/).
- An Android or iOS phone with [Expo Go](https://expo.dev/go) installed, on the same network as your computer. Expo Go must support SDK 58: if it says the project's SDK isn't supported, install the matching version from https://expo.dev/go.

Android Studio, a JDK and Xcode are not needed to run the app in Expo Go. Building for Android needs more; see [Android Builds](#android-builds).

## Running

```sh
git clone https://github.com/javidahmed64592/inabah.git
cd inabah
npm install
npm start
```

`npm start` starts the Expo development server (Metro, on port 8081) and prints a QR code.
It opens the app in the development build if one is installed. To use Expo Go instead, press `s` in the terminal to switch, then scan the QR code with Expo Go on Android, or with the Camera app on iOS.
The first load takes a few seconds while the app is bundled; after that, saving a file reloads the app on the phone.

In the terminal running `npm start`, press `r` to reload the app and `m` to open the developer menu on the phone (shaking the phone opens it too). Press `Ctrl+C` to stop the server.

## If the Phone Can't Connect

- **Expo Go times out with "Failed to download remote update"**: a firewall on your computer is blocking port 8081. With `ufw` (common on Arch-based distributions such as CachyOS, and on Ubuntu), allow it from your home network only, replacing the range with your own:

  ```sh
  sudo ufw allow from 192.168.0.0/24 to any port 8081 proto tcp
  ```

  The rule stays after a restart. With `firewalld`, open `8081/tcp` in the zone your network uses.

- **The QR code points to the wrong address**: if your computer has other network interfaces (Docker, virtual machines or a VPN), Expo may advertise one the phone can't reach. Start it with your computer's address on the home network, which `ip -4 addr` shows:

  ```sh
  REACT_NATIVE_PACKAGER_HOSTNAME=192.168.0.40 npm start
  ```

- **Still no connection** (a guest network, or a router that keeps devices apart): use Expo's tunnel, which goes through the internet instead of your home network: `npx expo start --tunnel`. It is slower, and if it stops at the tunnel step, a DNS filter on your network may be blocking Expo's tunnel service.

## Android Builds

Builds are made on your own computer: no Expo account is needed. Building for iOS needs a Mac and isn't set up yet.

### Setting Up the Computer

These steps are for CachyOS and other Arch-based distributions; package names differ elsewhere, but the parts are the same.

1. **JDK 17**, which Expo SDK 58 needs:

   ```sh
   sudo pacman -S --needed jdk17-openjdk
   ```

   `java -version` should show 17. If you have other JDKs, `archlinux-java status` shows the default.

2. **Android Studio**, from the AUR with an AUR helper such as `yay` (or `paru`), or the tarball from https://developer.android.com/studio:

   ```sh
   yay -S android-studio
   ```

   Open it once and run its setup wizard with the **Standard** options, which installs the Android SDK in `~/Android/Sdk`. Then, in **More Actions → SDK Manager** (tick **Show Package Details**), install **Android SDK Platform 37** (under Android 17.0) and, in **SDK Tools**, **Android SDK Build-Tools** and **Android SDK Platform-Tools**. Android Studio isn't needed open after this. The first build downloads the NDK, CMake and other tools it needs by itself.

3. **Environment variables**, in `~/.bashrc` (or your shell's config), then open a new terminal:

   ```sh
   export ANDROID_HOME=$HOME/Android/Sdk
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   ```

4. **The phone**: in **Settings → About phone** (on Samsung, **Software information**), tap **Build number** seven times to turn on **Developer options**, then turn on **USB debugging** there. Plug the phone in and accept the "Allow USB debugging?" prompt. `adb devices` should list it as `device`. If it says `no permissions`, install `android-udev` and plug it in again.

### Development Build

With the phone plugged in:

```sh
npm run android
```

This makes the native `android/` folder again from `app.json` and the config plugins (`npx expo prebuild`), builds the app, installs it on the phone, opens it and starts the development server.
The first build takes about 10 minutes, since Gradle downloads itself and the Android tools; later ones are much quicker. If the phone is locked when it finishes, unlock it and open **Inabah**.

After that, `npm start` is enough day to day: the development build on the phone connects to it, and saving a file reloads the app.
Build again (`npm run android`) only after adding a library with native code, changing `app.json`, or upgrading the Expo SDK; with Gradle's downloads cached, this takes about a minute. Always build with `npm run android` rather than `npx expo run:android` on its own: that only makes `android/` when the folder is missing, so changes to `app.json` would be left out.

### Release APK

A release APK is a standalone app that doesn't need the development server, for testers to install.
Android only installs an update over an app signed with the same key, so release builds are signed with an **upload key** that stays on your computer and out of the repository.

Create the key once:

```sh
mkdir -p ~/.keystores && chmod 700 ~/.keystores
keytool -genkeypair -v -keystore ~/.keystores/inabah-upload.jks -alias inabah-upload -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a password, then for the certificate's details: your name is enough, and the rest can be left blank. Then add the key to `~/.gradle/gradle.properties` (create it if it doesn't exist), using the full path and the same password for both:

```properties
INABAH_UPLOAD_STORE_FILE=/home/<you>/.keystores/inabah-upload.jks
INABAH_UPLOAD_KEY_ALIAS=inabah-upload
INABAH_UPLOAD_STORE_PASSWORD=<password>
INABAH_UPLOAD_KEY_PASSWORD=<password>
```

and make that file private with `chmod 600 ~/.gradle/gradle.properties`.
**Back up the `.jks` file and its password**: without them, testers have to uninstall the app before they can install a newer version.

Build the APK:

```sh
npm run build:apk
```

It's written to `android/app/build/outputs/apk/release/app-release.apk`.
The config plugin `plugins/with-android-release-signing.js` makes release builds use the upload key whenever those properties are set; without them, they are signed with Expo's shared debug key, which is fine for trying a release build yourself but not for sharing.
To check which key signed an APK:

```sh
$ANDROID_HOME/build-tools/37.0.0/apksigner verify --print-certs android/app/build/outputs/apk/release/app-release.apk
```

The certificate should show your name, not `CN=Android Debug`.

The development build and the release APK have the same application ID but different keys, so one has to be uninstalled before the other can be installed on the same phone.

### Learn to Pray and Public Releases

Learn to Pray, with the wudu guide, hasn't been reviewed yet, so a public release leaves it out and opens on Prayer Times instead. Development builds and `npm run build:apk` still have it. To build what the public gets:

```sh
npm run build:release
```

It sets `EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY=1`, and `scripts/learn-to-pray.js` lists the files that are left out. `metro.config.js` hides those files from the bundler, so neither the screens nor their content are inside the APK, and the build fails if any other code needs them. `npm run check:release-bundle` checks this in a few seconds without an Android build, and CI runs it. Code that shows or links to Learn to Pray asks `hasLearnToPray` in `src/release.ts`. A new screen or content file that belongs to it goes in the list.

Once Learn to Pray is reviewed, take the variable out of the `build:release` and `check:` scripts in `package.json`, and it's in the next release.

### Draft Content and Public Releases

A public release can't contain religious content still marked `draft`. `npm run build:apk` makes a **test build** (it passes `-PinabahTestBuild` to Gradle), which may contain drafts and shows "Draft, not yet reviewed" on each of them. Any other release build, such as `npm run build:release`, or `./gradlew bundleRelease` for Google Play, is a **public release**: before it builds anything, it runs `scripts/check-release-content.js`, and fails with a list of every draft text if there is one:

```
A public release can't contain content still marked draft. 3 texts are not reviewed yet:
  lines.json [0].arabic (takbir)
  ...
```

The config plugin `plugins/with-release-content-check.js` adds this check to the Android build. Run it on its own with `npm run check:release-content`. Content that the build leaves out isn't checked. Content in `src/content/samples/` isn't checked, because only development builds load it.

### Releasing on GitHub

The **Release** workflow (`.github/workflows/release.yml`) builds the public APK on GitHub, signed with the upload key, and attaches it to a **draft** release. Only people who can edit the repository see a draft; nothing is public until someone presses **Publish release**. It runs only when started by hand, and only from `main`.

Set it up once:

1. Make the upload key, if you haven't yet, and back it up (see [Release APK](#release-apk)). Use the same key on GitHub as on your computer: Android refuses an update signed with another one.
2. On GitHub, open **Settings → Environments → New environment** and name it `release`. Under **Deployment branches and tags**, choose **Selected branches and tags** and add `main`, so that no other branch can use the key.
3. Add the key and its passwords to that environment as secrets. On the computer that has the key, with the [GitHub CLI](https://cli.github.com) signed in, run these in the repository's folder. The last three ask for the value, so it doesn't stay in the shell's history:

   ```sh
   base64 -w0 ~/.keystores/inabah-upload.jks | gh secret set INABAH_UPLOAD_KEYSTORE_BASE64 --env release
   gh secret set INABAH_UPLOAD_KEY_ALIAS --env release        # inabah-upload
   gh secret set INABAH_UPLOAD_STORE_PASSWORD --env release
   gh secret set INABAH_UPLOAD_KEY_PASSWORD --env release     # the same password
   ```

   GitHub never shows a secret again, so this isn't a backup of the key.

To release a version:

1. Raise `version` in `app.json` and `package.json` (the same in both, such as `0.2.0`), run `npm install` to update the lock file, and merge that. `plugins/with-android-version-code.js` works out Android's version code from it, so a later version always installs over an earlier one.
2. On GitHub, open **Actions → Release → Run workflow**. It runs every check, builds the APK and stops if a secret is missing, the version is already released, any content is a draft, or the APK isn't signed with the upload key. Running it again replaces the draft.
3. Open the draft in **Releases**, download the APK and try it on a phone. The development build and a test build signed with another key have to be uninstalled first, which **deletes what was saved in them**: fasts, ticks and settings.
4. Write the notes, then press **Publish release**. GitHub adds the tag, such as `v0.2.0`, at that moment.

The APK is for ARM processors, which nearly all Android phones have; an emulator on a PC usually needs the one from `npm run build:release`.

Before publishing, check Google's rules for [developer verification](https://developer.android.com/blog/posts/android-developer-verification-rolling-out-to-all-developers-on-play-console-and-android-developer-console). Since 30 September 2026, Android in Brazil, Indonesia, Singapore and Thailand puts extra steps in front of apps from developers Google hasn't verified, even outside Google Play, and Google plans this everywhere from 2027.

## Testing, Linting and Formatting

Run every check, as CI does on each pull request and on `main`:

```sh
npm run check
```

Or one at a time:

```sh
# Type check
npm run typecheck

# Lint (ESLint with Expo's config; formatting problems are reported too)
npm run lint

# Check formatting (Prettier), or fix it with `npm run format`
npm run format:check

# Run the tests (Jest with jest-expo and React Native Testing Library)
npm test

# Run the tests again whenever a file changes
npm run test:watch

# Check the content files (also part of npm test)
npm run validate:content

# Check that the public release can be bundled without Learn to Pray
npm run check:release-bundle
```

Prettier uses its default style (`.prettierrc`); editors that format with Prettier pick it up from there.

Tests live in `__tests__/` and are named `*-test.tsx`. They aren't put in `src/app/`, because every file there becomes a screen.

Storage tests use real SQLite: `openNodeDb()` in `test-utils/node-db.ts` gives the storage code a database from Node's built-in `node:sqlite`, in memory or in a file, in place of expo-sqlite, which only runs on a phone. A screen test that renders the app's layout mocks `@/storage/open` with one of these (see `__tests__/tabs-test.tsx`).

Prayer time tests change the time zone they run in with `setPhoneTimeZone()`, to check that the phone's own time zone makes no difference. It comes from the test environment in `test-utils/time-zone-environment.js`, which a test file asks for with a `@jest-environment` comment at the top (see `__tests__/prayer-times-test.ts`). The same file compares the times with published timetables, allowing a minute for rounding.

Tests of anything animated run Reanimated without its native code: Jest's `resolver` in `package.json` and `test-utils/setup-reanimated.js` set this up, and animations then follow Jest's fake timers (see `__tests__/prayer-figure-test.tsx`).

### Changing the Prayer Figure

The figure (`PrayerFigure`) is drawn from the joints in `src/components/prayer-figure-poses.ts`: a point for each of the toe, ankle, knee, hip, shoulder, head, elbow and hand, in a 400 by 290 drawing. To adjust a position, change its points. To add one, add it to `positions` in `src/content/schema.ts`; the type check then asks for its joints and its screen-reader label.

To check it on a phone, open Settings → "Developer: check prayer figure" in a development build and choose each position in turn. It should move smoothly and be easy to recognise. Then turn on **Remove animations** in Android's accessibility settings: the figure should switch position straight away.

To check the Prayer Times screen on a phone, in a development build made after adding expo-localization and the date picker (`npm run android`): choose a location; compare the day's times with a local timetable; tap the date and pick another in the calendar; switch the phone between 12- and 24-hour time; and leave the app open, or in the background, past a prayer's time to see it move on. Then tap **Change times and Hijri dates**, choose another method and move a time by a few minutes: the times at the top should change at once, Prayer Times should show the same, and both should still be there after closing and reopening the app.

For the week and month: choose **Week** and check that all seven columns fit; choose **Month** and go to February 2027, where Ramadan should be shaded from the 8th; tap a few dates, whose times should appear under the calendar without anything moving; tap **See the week** to see that date's week; then choose **1 day later** under Hijri dates, and check that Ramadan moves to the 9th. With Android's largest font size, the week's table should scroll sideways rather than cut times off.

For fasting: in **Month**, mark today as **Fasted**, then clear it with **Not set**. A mark should come and go in the corner of the date without anything moving. Do the same in **Day** and **Week**, where the marks should match. Open **Fasts to make up**, enter a number from before the app, go back, and check that marking a day outside Ramadan as **Make-up fast** takes one off. Close and reopen the app; the marks and the number should still be there.

To check prayer notifications on a phone, in a development build made after adding expo-notifications (`npm run android`):

1. Open Prayer Times → **Prayer notifications**. All five should be off. Turn on the next prayer and allow notifications when Android asks.
2. On Android 14 or later, tap **Allow exact times** and allow alarms and reminders for Inabah. On return, the button should say that they are allowed.
3. To avoid a long wait, move that prayer's time to a few minutes from now under **Change times and Hijri dates**. Close the app by swiping it away, lock the phone and wait: the notification should arrive within the minute, and tapping it should open Prayer Times. Set the time back afterwards.
4. Do the same after restarting the phone without opening the app, and after changing the phone's time zone.
5. Turn the prayer off: no notification should arrive.
6. Turn off Inabah's notifications in the phone's settings and turn on a prayer: the screen should say that the phone doesn't let Inabah show them, without anything moving.

`adb shell dumpsys alarm | grep -A3 inabah` lists what Android has waiting. "Force stop" in Android's settings drops them all until the app is next opened. Some phones also hold notifications back to save battery; https://dontkillmyapp.com says how to stop that for each make.

### Hijri Dates

`src/prayer-times/hijri-months.ts` holds the length of every month from 1420 to 1500 AH, from [hijridate](https://github.com/dralshehri/hijridate), a Python package checked against the published Umm al-Qura calendar. The npm package `@umalqura/core` gives the same dates for all those years. The calendar in Unicode's data, which `Intl` uses in Node, agrees up to 1450 AH (2029) and is a day out in about a third of the months after it, so the tests compare with it only up to then.

To check the app header on a phone: on each tab, scroll the content and check that the title and gear stay in place, and that the gear is where it is on the other tabs. Tap the gear, then go back: the same tab should show. Then set the largest font size in Android's settings and check that the tab labels aren't cut off.

To check the practice screen on a phone, open Learn to Pray → **Practise the prayer**. Go through all 21 steps of Fajr with **Next**: the figure should move smoothly to each position, and the bar and buttons should stay where they are. Tap a few segments of the bar, and the names above it, to jump. Close the app fully and open the screen again: it should show the same step. Then choose **Dhuhr** and **Maghrib** at the top: each should start at its first step, with its rakahs named above the bar, and the segments of Dhuhr's 34 steps should still be possible to tap. Then set the largest font size in Android's settings and check that no words or marks are cut off, especially in Al-Fatihah and the blessings.

To check the follow-along on a phone, tap **Play** on the first step and put the phone down: it should go through the whole prayer by itself, in about five and a half minutes for Fajr at the slow pace, without the screen turning off. Each line should be marked in turn and scroll into view, and the count should go from "1 of 3" to "3 of 3" when bowing. Then play again and leave the app for a moment: it should be paused on the same line when you return. Open **Options** while it plays, change the pace and go back: it should carry on at the new pace. Check that the screen turns off as usual once it is paused.

To check the help levels on a phone, open **Options** in the practice screen and choose each level in turn, with a few lines ticked in **Words of the prayer** for "Hide the lines I know". Tap **Show the words** on a hidden line: the whole step's words should appear without anything moving, and be hidden again on the next step. The level should be kept after closing the app fully.

To check the words on a phone, open Learn to Pray → **Words of the prayer** and scroll through all nine groups. Tap a few lines to tick them, and one again to untick it: the count at the top should follow, and nothing should move. Close the app fully and open the screen again: the ticks should still be there. With TalkBack on, each box should read as a checkbox with the words it is for. Then set the largest font size and check that no words or marks are cut off.

To check the sources on a phone, open Learn to Pray → **Sources and review**: scroll to the end and open every link, each of which should show the source it names. Then set the largest font size and check that no text is cut off.

To check the help while learning on a phone, open Learn to Pray → **Still learning Al-Fatihah?**: the five phrases, the note that this is only while you learn and the advice to ask an imam should show, and both links at the end should open. Compare the Arabic with the hadith on Sunnah.com. Then set the largest font size and check that no words or marks are cut off.

To check the wudu guide on a phone, open Learn to Pray → **Wudu**: the six steps should show in order with their counts, and the link at the end should open the hadith on Sunnah.com. Then set the largest font size in Android's settings and check that no text is cut off.

### How the Times Compare With Timetables

These are the app's times with the method suggested for the UK (Moonsighting Committee) and the Hanafi Asr, minus the timetable's, in minutes. The first two timetables don't name their method. The third is the London Unified Prayer Timetable.

| Time    | Oxford, all of January 2026 | London, 7 days of June 2026 | London, 8 February to 9 March 2027 |
| ------- | --------------------------- | --------------------------- | ---------------------------------- |
| Fajr    | 0 to 1                      | 2 to 6                      | 3 to 6                             |
| Sunrise | 0                           | 2 to 3                      | 3 to 4                             |
| Dhuhr   | 4 to 5                      | -1 to 0                     | 0                                  |
| Asr     | 0 to 1                      | -1 to 0                     | -2 to -1                           |
| Maghrib | 2 to 3                      | 0                           | 0 to 1                             |
| Isha    | 0                           | -6 to 2                     | -8 to -5                           |

- The method adds 5 minutes to Dhuhr and 3 to Maghrib. London's timetables match that; Oxford's doesn't add them.
- The London Unified Prayer Timetable's [technical notes](https://londonsalahtimes.com/technical) explain the rest: it takes 3 minutes off sunrise and adds 2 to Asr, and its Fajr and Isha come from observations in the UK, not an angle. None of the app's methods does that, so none matches it all year.
- Its Fajr is earlier than the app's in both London columns. That matters to people who are fasting, who stop eating at Fajr.
- Fajr and Isha differ because authorities disagree on how dark the sky must be. With the Muslim World League method, Oxford's Fajr would be 18 to 23 minutes early and its Isha 21 to 22 minutes late.
- A fixed adjustment can match a timetable for a while, but not all year if the timetable uses another method.

The first two timetables are the Oxford Centre for Islamic Studies' and City St George's, University of London's, linked in `__tests__/prayer-times-test.ts`. The third was read from [AllPrayerTime.uk's Ramadan 2027 page](https://allprayertime.uk/prayer-times/london/ramadan/), which says it shows the timetable as published.

### Changing the Database

The database's version is kept in `PRAGMA user_version`. To change its tables, add a migration to the end of the list in `src/storage/migrations.ts`, numbered one after the last, and never change one that has been released: phones that already ran it won't run it again. Each migration runs in a transaction with the version change, so if it fails, the database stays at the old version with its data. Add a test that makes a database at the previous version, puts data in it, upgrades it and checks the data is still there. A phone with a database from a newer version of the app than the one installed shows an error instead of opening it.

To check on a phone that data survives a restart, change the theme in Settings and, in a development build, tick the sample line in Settings → "Developer: check saved data". Then close the app fully and open it again.

## Content

Religious content is in JSON files in `src/content/`, never in components. Their shape is defined in `src/content/schema.ts`, which the TypeScript types also come from:

- **Lines** (`lines.json`): the words said in the prayer or a guide. Each has an `id`, its `arabic`, `transliteration` and English `meaning`, and the `source` of the Arabic. A line from a hadith also has its `grading` and who graded it.
- **Prayers** (`prayers/<school>.json`): the steps that prayers share are in `parts`, each written once, however many rakahs and prayers it is in. Each prayer is an ordered list of parts, each with its rakah (a number, or `closing` for the steps after the last one). A step has a position (`standing-hands-raised`, `standing-hands-folded`, `standing` with the arms at the sides, `bowing`, `prostrating`, `sitting`, `sitting-head-right` or `sitting-head-left`), title, instruction and the lines said in it. A line in a step can have a `repeat` count and a `cue`, such as "as you bow". `src/content/prayers.ts` puts the prayers together for the app.
- **Guides** (`guides/<school>.json`): ordered steps for something done around the prayer, such as wudu, or the parts of the help while learning Al-Fatihah. A step can say how many `times` it is done.

Prayers and guides are keyed by school: each file is for one school, named after it, so another school is a new file, not new code.

Every text that can be wrong on its own (Arabic, transliteration, meaning, instruction and cue) is an object with its own review status, because the Arabic may be approved while its transliteration is still a draft:

```json
{ "text": "…", "status": "draft" }
```

Only the owner changes a status to `reviewed`, after a named reviewer approves the text, and then adds who and when: `"reviewedBy": "…", "reviewedOn": "2027-01-15"`. A text taken from somewhere other than its item's source has its own `source`. A source has a `type` (`quran`, `hadith` or `scholarly`), `name`, an https `url` and a `reference`, such as `2:255`.

Show a reviewed text's status with `DraftLabel` (`src/components/draft-label.tsx`), which shows "Draft, not yet reviewed" for a draft and nothing otherwise. A public release can't contain drafts (see [Draft Content and Public Releases](#draft-content-and-public-releases)).

A new file must be listed in `src/content/index.ts`. `npm run validate:content` (and CI's "Validate content" step) checks every file with `validateContent()` in `src/content/validate.ts`, and fails on a missing source, an invalid status, an unknown field, an id used twice, a line or part id that doesn't exist, a part that no prayer uses, a file whose school doesn't match its name, or a file that isn't listed. Each problem names the file and where in it. `src/content/samples/` holds content used only to check rendering, and isn't checked.

`__tests__/prayer-content-test.ts` checks the prayer's steps against the plan. It also compares the Qur'an passages character by character with Tanzil's own file, kept unchanged in `test-utils/tanzil/quran-uthmani.txt`. Never edit that file; to update it, download it again from [tanzil.net/download](https://tanzil.net/download/) (Uthmani, "Text (with aya numbers)", the page's default options). Points for the reviewer to settle are in `docs/reviewer_questions.md`.

### Religious Review

`npm run build:review` writes `review-checklist.docx`, a Word document for a reviewer who hasn't seen the code: every text still marked `draft`, in the order it appears in the app (steps and rakahs that come again refer back to the first time), with a column for "yes" and one for a correction, then the questions in `docs/reviewer_questions.md`. The file isn't committed. Texts marked `reviewed` have nothing to fill in, so after making corrections and recording what was approved, run it again to get what is left. The numbers change each time, so keep the copy that was sent to the reviewer.

The drawings in it are pictures in `docs/review/`, one for each position. They don't update by themselves: when a drawing in `prayer-figure-poses.ts` changes, replace its picture with a screenshot from the figure check screen.

## City List

The Location screen searches `src/location/cities.json`: every city of about 5,000 people or more, with its region, country, coordinates and time zone, from [GeoNames](https://www.geonames.org). Cities of 100,000 people or more also have their other names in Latin letters, so "Mecca" finds Makkah. The file is about 3.3 MB, or 1.3 MB compressed.

`scripts/build-city-list.js` makes it from two packages that republish GeoNames' files, each pinned to a version and checked against its hash. To update the list, change the version and hash of each in the script, run `npm run build:cities` (it downloads about 40 MB and needs `tar`), run the tests, and commit the new file with the new dates in `THIRD_PARTY.md`.

To check location on a phone, in a development build made after adding expo-location (`npm run android`):

1. In Prayer Times, tap **Choose a location**, then **Use my location**. Android should offer only the approximate location. Allow it: the nearest city should be shown.
2. Turn on flight mode, close and reopen the app, and check that the location is still there and that a city can be searched for and picked.
3. Refuse the permission (reset it in Android's settings for Inabah) and check that the search still works. After refusing twice, **Open settings** should open Inabah's page in the phone's settings.
4. Turn off location for the whole phone and tap **Use my location**: the app should say so.

## Qibla

Tests can't show that the compass points the right way, so check it on a phone, in a development build made after adding expo-location (`npm run android`). The compass needs Android 12 or later.

1. Choose a location, open **Qibla** and tap **Use the compass** if it's there. Lay the phone flat, away from metal, and turn around slowly: the dial should follow smoothly, without spinning round as you pass north.
2. Turn until it says **Facing the Qibla**. Compare the direction with a trusted reference, such as a mosque's prayer hall, or a line drawn to the Kaaba on a map. Do this at two places or more, setting the location at each.
3. Switch to another tab and back, and leave the app and reopen it: the dial should pick up where the phone now points.
4. Turn off location for the whole phone, then reopen the app: within a few seconds it should give the turn from north and ask you to check that location is on.
5. Hold the phone near a magnet or something large made of metal: a warning should appear under the dial with how to recalibrate. Move away and follow it: the warning should go. Some phones don't report a poor reading, so if it never appears, note the phone's model.
6. Refuse the location permission: the turn from north should still be there. With the largest font size, no text should be cut off.

## Mosque Finder

Tests check the link for each platform, but not that a maps app opens it, so check that on a phone:

1. Open **Prayer Times** and tap **Find a mosque nearby**: the maps app should open with mosques near you. Go back: Inabah should be as you left it.
2. On Android, turn off every maps app in the phone's settings and tap it again: the note under the button should say what to do, and nothing under it should move. Turn them back on afterwards.

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`. It installs the dependencies with `npm ci`, then runs the type check, lint, format check, content check, tests and a bundle of the public release as separate steps, so a failed run shows which one failed.

`.github/workflows/release.yml` runs the same checks, then builds a release; see [Releasing on GitHub](#releasing-on-github).

## Project Layout

```
inabah/
├── .github/workflows/  # CI, and the release build
├── __tests__/          # Tests (*-test.tsx)
├── app.json            # App name, version, identifiers, icons and Expo plugins
├── assets/images/      # App icon, notification icon and splash image
├── metro.config.js     # The bundler's settings: leaves Learn to Pray out of public releases
├── plugins/            # Expo config plugins, which change the generated native projects
├── scripts/            # Node scripts, such as the check for draft content in public releases
├── docs/               # This guide
├── src/app/            # Screens: each file is a screen (Expo Router), _layout.tsx wraps them
├── src/components/     # Shared components
├── src/content/        # Religious content in JSON files, its schema and its validator
├── src/location/       # The saved location, the offline city list and the phone's location
├── src/notifications/  # Planning prayer notifications and giving them to the phone
├── src/practice/       # The timing of the prayer follow-along
├── src/prayer-times/   # Working out prayer times, and the settings for it
├── src/qibla/          # The direction of the Kaaba, and the phone's compass
├── src/storage/        # The on-device database: opening it, migrations, reading and writing data
├── src/theme/          # Colours and fonts
└── test-utils/         # Helpers for tests
```

The `android/` and `ios/` folders are generated by Expo when a native build is made, and are not committed: change native settings in `app.json` or a config plugin, never in `android/` itself.
