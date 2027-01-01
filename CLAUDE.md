# Inabah

A free, open-source, offline app for Android and iOS that helps people learn to pray, keep up with daily practice, and keep a personal collection of Qur'an verses and hadith with their own notes.
Built with Expo (SDK 58), React Native and TypeScript (strict), with Expo Router. Android first; iOS follows.

Open work and its requirements are in the backlog (project `inabah`), not in this file.

## Product Goal

Help people turn to their faith when they need it and learn how to live by it, whether they are new to Islam, returning to it or already practising.
The app supports learning and reminders; it isn't designed to maximise usage time.
The owner is a developer, not a religious authority, so religious content is sourced and reviewed.

## Constraints

- Free and MIT-licensed: no charges, ads or income of any kind.
- No server run by the owner, no accounts. Personal data stays on the device.
- Religious text comes only from public, trusted sources, within their terms and with credit (in `THIRD_PARTY.md`, and next to each item in the content files).
- The follow-along in Learn to Pray is practice outside prayer, not something to use during prayer.

## How the App Works

Keep this section true: update it in the same change that adds or changes a part of the app.

- **Tabs** (`src/app/(tabs)/`): Learn to Pray (`index`), Prayer Times and Qibla, using Expo Router's native tabs. Learn to Pray links to the practice screen, the words screen, the help while learning Al-Fatihah, the wudu guide and the sources screen. Labels always show; when the system font size would cut them off, "Learn to Pray" and "Prayer Times" become "Learn" and "Times" (`src/components/tab-labels.ts`). Android's tab bar holds at most five tabs.
- **App header** (`src/components/app-header.tsx`): the top of every tab: its title and a gear that opens Settings. `Screen` puts it above the scrolling content, so it stays in place. Every tab's screen uses `Screen`.
- **Theme** (`src/theme/`): light and dark colours (turquoise main colour, cobalt accent, red for the prayer mat; `scene` holds the prayer figure's), following the theme setting: the phone's own setting, light or dark. Screens get them from `useColors()`; never hard-code a colour.
- **Arabic** (`src/components/arabic-text.tsx`): `ArabicText` shows Arabic right to left in Amiri Quran, with a line height of about twice the font size so marks aren't clipped. The font is loaded behind the splash screen in `src/app/_layout.tsx`. Use `ArabicText` for all Arabic.
- **Arabic check** (`src/app/arabic-check.tsx`): development builds only, linked from Settings. Shows Qur'an 2:255 from `src/content/samples/arabic-check.json` at two sizes, to check rendering.
- **Prayer figure** (`src/components/prayer-figure.tsx`): `PrayerFigure` draws the position it is given, in SVG, and moves to a new one in 0.8 seconds, or straight away when the phone is set to reduce motion (`useReduceMotion()`). The joints of each position are in `prayer-figure-poses.ts`; TypeScript and a test fail if a position in the content schema has no drawing or screen-reader label. The figure has no facial features. It faces the right of the picture, so turning its head right shows us its face and turning it left shows the back of its head.
- **Figure check** (`src/app/figure-check.tsx`): development builds only, linked from Settings. Shows the figure in each position, to check it is recognisable and moves smoothly on a phone.
- **Storage** (`src/storage/`): one SQLite database on the device (`inabah.db`, expo-sqlite), opened behind the splash screen by `StorageProvider` in `src/app/_layout.tsx`; if it can't be opened, a screen says so and nothing is deleted. Screens get it from `useDb()` and read and write it only through the functions in `src/storage/` (settings, known lines and fasts so far), never with SQL of their own. The schema changes only through numbered migrations in `src/storage/migrations.ts`, each run in a transaction with `PRAGMA user_version`, so a failed migration leaves the old data as it was.
- **Settings** (`src/app/settings.tsx`, `src/storage/settings-provider.tsx`): opened with the gear in the app header, not a tab. The school of law (only Hanafi, with a note that others will follow) and the theme, as lists of choices (`src/components/choice-list.tsx`), the location, a link to the calculation settings, then the credits that the bundled texts' terms ask for (`src/components/credits.tsx`). `SettingsProvider` loads them behind the splash screen and applies the theme with `Appearance.setColorScheme`, so the app, including the native tab bar, never shows in the wrong theme first. Screens read settings with `useSettings()` and change them with its `changeSetting`, which saves the change and shows it on every screen straight away; never call `setSetting` from a screen. A new setting goes in `src/storage/settings.ts` with its default and a check for the values it can take.
- **Saved data check** (`src/app/storage-check.tsx`): development builds only, linked from Settings. Shows the database version and ticks a sample line, to check it is still there after the app restarts.
- **Content** (`src/content/`): lines (`lines.json`), prayers (`prayers/<school>.json`) and guides (`guides/<school>.json`) in JSON, listed in `src/content/index.ts`. Their shape is a zod schema in `src/content/schema.ts`, which the types come from; zod is a dev dependency, so the app imports only types from it (`import type`). `validateContent()` in `src/content/validate.ts` checks every file in CI (`npm run validate:content`). The files hold Al-Fatihah, Al-Kawthar and Al-Ikhlas, the other words of the prayer, the five daily prayers with the Hanafi details, the wudu guide and the help while learning Al-Fatihah, all drafts. The list of schools is in `src/content/schools.ts`, which settings use too.
- **Prayers** (`src/content/prayers.ts`): a prayers file has `parts`, the steps that prayers share (such as bowing and prostrating), each written once, and `prayers`, each a list of parts with the rakah each is in. `prayerSteps()` in `prayer-steps.ts` puts them together, giving a step an id such as `rakah-2-bow`. Get prayers with `findPrayers()` or `findPrayer()`, never from the JSON. A part's source is for the way of praying; a prayer's is for its number of rakahs. Only the obligatory prayers are there: no Witr or sunna prayers.
- **Practice** (`src/app/practice.tsx`, `src/components/prayer-practice.tsx`): one of the five daily prayers of the chosen school, a step at a time, opened from Learn to Pray: the practice note, the prayers to choose from (`prayer-picker.tsx`, saved as the `practicePrayer` setting; another prayer starts at its first step), the prayer figure, the step's title and instruction, then its lines (`prayer-line.tsx`) with when and how many times each is said. The bar (`step-progress.tsx`) and Back and Next stay at the bottom, in the same place on every step; the bar has a segment for each step and a name for each part (`rakah-names.ts`), both of which can be tapped. The place is kept as the `practiceStep` setting, a step's id; an id that no longer exists starts from the beginning. Play goes through the prayer by itself (see Follow-along). Get a line with `findLine()` in `src/content/prayers.ts`.
- **Follow-along** (`src/practice/`): `useFollowAlong()` holds the place in the prayer and plays it: each line in turn, marked and brought into view, with a count ("2 of 3") over "Say 3 times". `follow-along.ts` has the timing, from the length of the transliteration and the pace (the `practicePace` setting). What says the words is a `Speaker`, a clock for now, so recorded audio can replace it without changing the screen. It keeps the screen awake only while playing (expo-keep-awake) and pauses when the app is left; while another screen is over the practice screen, it waits. A step chosen by hand while it plays goes on from there; Play on the last step starts again from the first.
- **Help levels** (`src/practice/help-levels.ts`): how much of the words the practice screen shows, saved as the `practiceHelp` setting: everything, all but the lines ticked as known, the first word of each line, or none. The cue and count always show. "Show the words", in place of any hidden line, shows the whole step until it is left. `PrayerLine` keeps the room of hidden words, so nothing moves. This and the pace are chosen on the Practice options screen (`src/app/practice-options.tsx`), opened with Options in the practice screen's header.
- **Words** (`src/app/words.tsx`, `src/components/word-list.tsx`): every line of the prayer once, in the groups of `src/content/word-groups.ts`, opened from Learn to Pray. Tapping a line ticks it as known; `useKnownLines()` reads and saves the ticks (`src/storage/known-lines.ts`). A plain count, such as "12 of 35 lines known", with no dates or targets. A test fails if a line of a prayer is in no group.
- **Wudu** (`src/app/wudu.tsx`, `src/components/guide-steps.tsx`): the wudu guide of the chosen school, opened from Learn to Pray. `GuideSteps` shows any guide's steps in order with how many times each is done ("No number given" if the guide has none), then a link to its source. It doesn't show a step's `lines`, since no guide has any yet. Get a guide with `findGuide()` in `src/content/guides.ts`.
- **Still learning Al-Fatihah?** (`src/app/still-learning.tsx`, `src/components/learning-help.tsx`): what can be said in prayer until Al-Fatihah is known, with, above the words, that it is temporary and to ask an imam, opened from Learn to Pray. It is the `learning-fatihah` guide of the chosen school, with its words in `lines.json` (`learning-1` to `learning-5`, not part of the words list); `LearningHelp` shows its parts, then a link to every source they name.
- **Sources and review** (`src/app/sources.tsx`, `src/components/source-list.tsx`): how many texts of each kind have been reviewed and by whom, then every source once, with its link, grading and where it is used, opened from Learn to Pray. `sourcesAndReview()` in `src/content/sources.ts` reads it all from the content files, so a new source appears by itself. A notice that a source's terms ask for goes in `sourceNotices` in `credits.tsx`.
- **Qur'an** (`src/content/quran.ts`, `src/content/quran/`): all 6,236 verses in Tanzil's Arabic and Pickthall's translation, offline. No screen shows them yet. Get a surah with `findSurah()`, never from the JSON, which is read only when first needed: it gives each verse and, apart from it, the Bismillah, which Tanzil's file keeps inside a surah's first verse. `arabic.json` and `translation.json` are made by `scripts/build-quran.js`; never edit them by hand. Their status is `verbatim`: copied from a public, trusted source and shown by `__tests__/quran-test.ts` to match it exactly, so they need no named reviewer. Names, versions and credits are in `sources.json`, which the credits in Settings use. Pickthall is there until QuranEnc allows a modern translation; `docs/maintenance_guide.md` says how to change it.
- **Drafts** (`src/components/draft-label.tsx`, `scripts/check-release-content.js`): wherever a content text is shown, `DraftLabel` shows "Draft, not yet reviewed" if its status is `draft`. A line's texts share one label while all of them are drafts; once one is reviewed, each draft has its own. Development builds and test builds (`npm run build:apk`) may contain drafts; any other release build is a public release, and fails before building if any text in `src/content/` is a draft, listing them (`plugins/with-release-content-check.js`). It also fails if the Qur'an files don't match their sources exactly. `src/content/samples/` is loaded only behind `__DEV__`, so it isn't in release builds, and isn't checked.
- **Prayer times** (`src/prayer-times/`): `calculatePrayerTimes()` in `calculate.ts` wraps the `adhan` library, offline. It takes a location (coordinates and time zone), a calendar date and settings, and returns the moments of the five prayers and sunrise. Show them in the location's time zone, not the phone's. A time is null when it doesn't happen that day, inside the polar circles. The options and their defaults (Hanafi Asr, Muslim World League, the high-latitude rule `adhan` recommends) are in `settings.ts`; `saved-settings.ts` holds what the person has chosen, saved as the `prayerTimes` setting, and suggests a method from the location's country (`suggestedMethod()`); pass its `resolvePrayerTimeSettings()` to every calculation. Names to show are in `labels.ts`. Get prayer times only from here, never from `adhan` directly: it reads dates in the phone's time zone and can be a day out near the date line.
- **Prayer Times screen** (`src/app/(tabs)/prayer-times.tsx`, `src/components/prayer-times-views.tsx`): once a location is chosen, the next prayer with the time left, then the times of a day (`prayer-times-day.tsx`), with the current and next prayers marked, or of a week (`prayer-times-table.tsx`), a row for each day; tapping a row shows that day. The month (`prayer-times-month.tsx`) is a calendar of six weeks; tapping a date shows its times under the calendar, with a link to its week. The Hijri date is always beside the Gregorian one, and Ramadan is shaded. Weeks start on the phone's first day of the week. It shows the day, week or month with today in it until another is chosen with the arrows or the phone's own calendar (`date-picker.tsx`). `prayersNow()` in `src/prayer-times/now.ts` works out the current and next prayers from the day before, the day and the day after, since Isha can run past midnight; no prayer is current from sunrise to Dhuhr. `useNow()` updates at each minute and when the app is opened again. Clock times follow the phone's 12- or 24-hour setting (expo-localization). It names the method and Asr time it used, with a link to change them.
- **Prayer notifications** (`src/app/notifications.tsx`, `src/notifications/`, `src/components/prayer-notifications.tsx`): one when each prayer's time begins, all off by default; the prayers turned on are the `prayerNotifications` setting. Opened from Prayer Times and Settings with `NotificationsLink`. Everything is scheduled on the phone (expo-notifications), with no push notifications: Firebase comes with the library on Android, but does nothing without a configuration, so never add a `google-services.json`. `planPrayerNotifications()` works out the coming days (30 on Android; 10 on iOS, which keeps only 64 waiting, so other notifications have 14 to share), and `replacePrayerNotifications()` gives them to the phone. `PrayerNotifications`, in the root layout, does both again when the app starts or is opened again and when a setting they depend on changes, and opens Prayer Times when one is tapped. Their ids start with `prayer-`, and only those are replaced or cancelled; give another kind of notification its own prefix. Android 14 and later ask the person to allow exact times (`SCHEDULE_EXACT_ALARM`), and without that they can be late; never use `USE_EXACT_ALARM`, which Google Play keeps for alarm and calendar apps. Call expo-notifications only from `phone-notifications.ts` and that component. Tests use the stand-in in `test-utils/setup-notifications.js`.
- **Mosque finder** (`src/components/mosque-finder.tsx`): "Find a mosque nearby" on Prayer Times, with or without a location chosen, opens the phone's maps app with a search for "mosque" (`mosqueSearchUrl()` in `mosque-search.ts`). The link never holds a location; the maps app uses its own. If no app can open it, what to do takes the place of the note under the button.
- **Fasting** (`src/app/fasting.tsx`, `src/storage/fasts.ts`, `src/components/fast-*.tsx`): in every Prayer Times view, all year, each day up to today can be marked Fasted, To make up (in Ramadan) or Make-up fast (other days), or cleared, with `FastPicker`: under the day's times, under the week's table (`fast-week.tsx`, a row of its days to choose from) and under the month's calendar. `FastMark` marks it in the corner of its date in the week's row and the month. `useFasts()` reads and records them. They are kept by Gregorian date with what the person chose, so moving Hijri dates never changes a record or a count. `FastingLink` shows how many are left to make up and opens the Fasts to make up screen, where fasts from before the app are added (the `earlierFasts` setting). `countFasts()` works out what is left: earlier ones and those to make up, less make-up fasts, never below 0. No streaks, no total of fasts kept, and no words like "missed".
- **Hijri dates** (`src/prayer-times/hijri.ts`): `toHijri()` gives the expected date by Saudi Arabia's Umm al-Qura calendar, from a table of month lengths (`hijri-months.ts`, 1420 to 1500 AH; null outside it), moved by the `hijriShift` setting: how many days later months start, from -2 to 2. Never use `Intl`'s Hijri calendar: Hermes doesn't document one, and ICU's is a day out in many months after 1450 AH.
- **Calculation settings** (`src/app/calculation.tsx`): the method (the suggested one unless another is chosen), the Asr time, minutes to add or take away from each time, the rule for short summer nights, and moving Hijri dates by a day or two, opened from Prayer Times and Settings with `CalculationLink`. Today's times stay at the top and follow each change.
- **Location** (`src/app/location.tsx`, `src/location/`): where prayer times are for, saved as the `location` setting (null until chosen) and opened from Prayer Times and Settings with `LocationLink`. It comes from the phone (`phone-location.ts`, expo-location) or a city search (`cities.ts`). Both are offline: the search and the name of the nearest city use `cities.json`, about 69,000 GeoNames cities, which is read only when first needed. Never use expo-location's geocoding, which sends the location to a server. The app asks only for the approximate location (`app.json` blocks the precise one), once the person taps "Use my location", and keeps it to about a kilometre. A saved location's time zone is always one the phone knows. Never log a location or put one in an error message.
- **Qibla** (`src/app/(tabs)/qibla.tsx`, `src/components/qibla-compass.tsx`, `src/components/qibla-dial.tsx`, `src/qibla/`): the direction of the Kaaba from the saved location (`qiblaBearing()` in `direction.ts`, from `adhan`), on a dial that turns with the phone, the short way round past north. It counts as facing the Qibla within 5 degrees, until the phone is 8 away. `useCompass()` reads the phone's compass with expo-location only while the tab is showing. It uses true north only, never magnetic north in its place. That needs permission for the approximate location, asked for only when "Use the compass" is tapped, and Android 12: before that, expo-location fails without the precise location. Without a reading, the dial stays with north at the top and the screen gives the turn from north. When the phone says a reading is poor (accuracy 0 or 1), a warning with how to recalibrate takes the place of the note under the dial, and the screen never says for sure that the phone faces the Qibla. On Android the accuracy can come from the accelerometer instead, so a poor reading can go unwarned. Within 25 km of the Kaaba it says that the direction may be well out.
- **Backups**: `allowBackup` is off in `app.json`, so Android doesn't copy the database to the person's Google account. The owner may offer that later.
- Not built yet: the personal collection.

## Where to Look

- `README.md`: for the app's users: what it is, its goal, who it's for and its principles. Only update it when something users see changes.
- `docs/maintenance_guide.md`: for developers: requirements, running the app in Expo Go, fixing the phone's connection, the checks, CI and the project layout. Update it when a change affects how the app is run, built, tested or laid out; technical details go here, not in the README.
- `docs/reviewer_questions.md`: points in the content for the reviewer to settle. Add one instead of adding a detail without a source. `npm run build:review` puts them in the reviewer's checklist, so write them in plain words.
- `THIRD_PARTY.md`: credits and terms for third-party content, fonts and images. Add an entry whenever one is added.
- `app.json`: the app's name, version, identifiers, icons and Expo plugins.

## Layout

- `src/app/`: screens. Every file here becomes a route (Expo Router); `_layout.tsx` wraps the screens in it. `(tabs)/` holds the tabs. Keep components, hooks and other code that isn't a screen outside this folder.
- `src/components/`, `src/theme/`: shared components, and the colours and fonts.
- `src/content/`: religious content in JSON files, with its schema and validator. `samples/` holds content used only to check rendering, and isn't validated.
- `src/location/`: the saved location, the city list and search, and the phone's location. `cities.json` is made by `scripts/build-city-list.js`; never edit it by hand.
- `src/notifications/`: planning prayer notifications and giving them to the phone.
- `src/practice/`: the follow-along's timing and place in the prayer, and the help levels.
- `src/prayer-times/`: working out prayer times and Hijri dates, and the settings for them.
- `src/qibla/`: the direction of the Kaaba, and the phone's compass.
- `src/storage/`: the on-device database: opening it, migrations, and the functions that read and write each kind of data.
- `__tests__/`: tests, named `*-test.tsx`. Not in `src/app/`, for the reason above.
- `test-utils/`: helpers for tests, such as `openNodeDb()`, which runs the storage code against real SQLite in Node, and `time-zone-environment.js`, which lets a test change the phone's time zone. `tanzil/` holds Tanzil's own files of the Arabic and the translation, which the app's Qur'an files are made from and compared with; never edit them.
- `assets/images/`: the app icon, notification icon and splash image (placeholders from Expo's template for now).
- `plugins/`: Expo config plugins, which change the generated native projects. `with-android-release-signing.js` signs release builds with the upload key named in `~/.gradle/gradle.properties`; `with-release-content-check.js` stops a public release that contains draft content.
- `scripts/`: Node scripts, such as `check-release-content.js`, `build-quran.js` and `build-review-checklist.js`.
- `docs/`: the maintenance guide and the reviewer's questions. `review/` holds a picture of each prayer position for the checklist; remake it when a drawing changes.
- `.github/workflows/ci.yml`: CI, running the same checks as `npm run check`.
- `android/` and `ios/` are generated by Expo for native builds and are not committed.

`@/` imports from `src/` (for example `@/app/index`).

## Commands

```sh
npm install          # install dependencies
npm start            # start the dev server; the development build (or Expo Go) on the phone connects to it
npm run android      # regenerate android/, build the development build, install it on the USB-connected phone, start the dev server
npm run build:apk    # build a test APK (drafts allowed and labelled), signed with the upload key, in android/app/build/outputs/apk/release/
npm run check:release-content  # list any draft content, which blocks a public release
npm run build:review  # make review-checklist.docx, the religious reviewer's checklist, from the draft content and docs/reviewer_questions.md
npm run check        # every check below; all must pass before a PR (CI runs them too)
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint with eslint-config-expo and Prettier; warnings fail
npm run format       # format everything with Prettier (format:check only reports)
npm test             # Jest with jest-expo and React Native Testing Library
npm run build:cities  # download GeoNames data and remake src/location/cities.json; only to update the list
npm run build:quran  # remake the Qur'an files in src/content/quran/ from test-utils/tanzil/; only after replacing a source file
npm run validate:content  # check the content files (also part of npm test)
```

## Rules That Are Easy to Break

- **Add packages with `npx expo install <package>`** (add `--dev` for dev tools), not `npm install <package>`, so the version matches the Expo SDK. `npx expo install --check` reports any that don't.
- **`react-dom` stays at exactly the same version as `react`.** Without it, a fresh install pulls a newer `react-dom` as an optional peer of Expo Router, and `npm install` fails with `ERESOLVE`. Only a clean install shows this, so test dependency changes with `npm ci` in a fresh copy.
- **Adding a library with native code, or changing `app.json`, needs a new development build** (`npm run android`); JavaScript changes don't. Expo Go only has Expo's own native modules, so it can't run the app once one of those is added.
- **Never change a migration once it has been released; add a new one.** Each new migration needs a test that upgrades a database made by the previous version, with data in it, without losing that data (see `__tests__/storage-migrations-test.ts`).
- **Never create or edit `android/` or `ios/` by hand.** Native settings go in `app.json` and config plugins (`plugins/`); a plugin that changes generated files throws if they no longer look as it expects, and has a test.
- **Signing keys and their passwords never go in the repository.** The upload key and its passwords live in `~/.gradle/gradle.properties` on the owner's computer.
- **The Android application ID `io.github.javidahmed64592.inabah` can never change** once the app is on Google Play. The iOS bundle identifier is the same.
- **Expo's APIs change with every SDK.** Check the docs for SDK 58 (https://docs.expo.dev/versions/v58.0.0/) rather than relying on memory.

## Conventions

- Religious content lives in data files, never hard-coded in components.
- Every content item has a source, and every text in it that can be wrong on its own (Arabic, transliteration, meaning, instruction, cue) has its own review status, `draft` or `reviewed`. Code never changes a status to `reviewed`; only the owner does, after a named reviewer approves it, and records `reviewedBy` and `reviewedOn`. The one exception is the full Qur'an and its translation (`verbatim`, see Qur'an above): text written for this app, such as a transliteration, instruction or cue, always needs a named reviewer, and so does every text in the lines, prayers and guides files.
- Show every content text with a `DraftLabel` for its status (`verbatim` text has none), and load anything from `src/content/samples/` only behind `__DEV__`.
- Test fixtures use placeholder text such as "(Arabic)", never real or made-up Qur'an or hadith text.
- Never write, paraphrase or "correct" Qur'an or hadith text. Copy it exactly from the named source. No AI-generated recitation.
- Content is keyed by school of law (`hanafi` first), so other schools are added as content, not code.
- Everything works offline. Any feature that needs a connection must fail quietly without affecting the rest.
- No streaks, guilt messages or usage-time mechanics. No analytics or tracking.
- Notes about someone's faith are private: never log them or send them anywhere.
- Arabic is right-to-left, uses a font with full Qur'anic marks, and is never cut off.
- Keep moving parts to a minimum: nothing already on a screen moves when something else appears, disappears or changes. Keep room for text that comes and goes, swap it for other text of the same height, or put it last, with nothing under it.
- Every behaviour change has a test.
- Prettier's default style (`.prettierrc`); run `npm run format` rather than formatting by hand.

## Decisions

Settled with the owner; don't reopen them without asking.

- **Android first, then iOS**, from one codebase. The owner tests on an Android phone and builds on Linux, which can't build for iOS.
- **The Hanafi school first.** Other schools are added over time, each as content.
- **Learn to Pray is a step-by-step flow.**
- **The Qur'an can be released without a named reviewer**, because it is copied from public, trusted sources, as long as the tests show that the Arabic and the translation match them exactly.
- **Text first, audio later.** The positions and words come before any recitation audio.
- **Prayer times are by location**, with day, week and month views and Ramadan highlighted.
- **The collection is the user's own**: they browse and search verses themselves, save them and add notes. Daily reminders come from what they have saved.
- **No streaks**: only gentle encouragement to return.
- **The README is for users; the maintenance guide is for developers.**
