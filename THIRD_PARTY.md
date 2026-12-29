# Third-Party Content and Credits

Inabah's own code is under the [MIT License](LICENSE). The third-party material below is not: each item keeps its own terms, set by its source, and is listed here with its credit.

Religious text (Qur'an, hadith and the words of the prayer) is only ever taken from public, trusted sources, within their terms, and is never written or changed by this project. The source of each item is also recorded next to it in the app's content files.

## Content

| What                                                                                                      | Where                                   | Source                                                                                                                                                | Terms                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Qur'an 2:255 (Ayat al-Kursi), Uthmani script, used only in development builds to check how Arabic renders | `src/content/samples/arabic-check.json` | [Tanzil Quran Text](https://tanzil.net) (Uthmani, version 1.1), © 2007-2026 Tanzil Project                                                            | [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Verbatim copies only: the text must not be changed. Tanzil Project must be credited, with a link to [tanzil.net](https://tanzil.net) so users can keep track of changes. |
| Qur'an 1:1-7, 108:1-3 and 112:1-4, Uthmani script                                                         | `src/content/lines.json`                | [Tanzil Quran Text](https://tanzil.net) (Uthmani, version 1.1), © 2007-2026 Tanzil Project                                                            | [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/), as above. The notice and link are also in the app, in Settings.                                                                                                          |
| The full Qur'an text file, used only by the tests and not in the app                                      | `test-utils/tanzil/quran-uthmani.txt`   | [Tanzil Quran Text](https://tanzil.net) (Uthmani, version 1.1), © 2007-2026 Tanzil Project                                                            | As above. The file is unchanged and has Tanzil's full notice at its end.                                                                                                                                                                                   |
| English meaning of those verses                                                                           | `src/content/lines.json`                | Marmaduke Pickthall, _The Meaning of the Glorious Koran_ (1930), as published by [Tanzil](https://tanzil.net/trans/en.pickthall)                      | Credited in the app, in Settings. Interim choice, until a modern translation is agreed.                                                                                                                                                                    |
| Arabic words of the prayer, from hadith                                                                   | `src/content/lines.json`                | [Sunnah.com](https://sunnah.com): Sahih al-Bukhari 780, 789, 796, 831, 834, 3370 and 6115; Sunan Abi Dawud 775, 832, 871 and 996; Sunan Ibn Majah 897 | Short phrases, each with its page and grading in the content file.                                                                                                                                                                                         |

## Fonts

| What                                      | Where                                                                                | Source                                                                                  | Terms                                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Amiri Quran, for Arabic and Qur'anic text | The [`@expo-google-fonts/amiri-quran`](https://github.com/expo/google-fonts) package | [Amiri](https://github.com/aliftype/amiri), © 2010-2022 The Amiri Quran Project Authors | [SIL Open Font License 1.1](https://openfontlicense.org); the licence comes with the package as `LICENSE_FONT` |

## Libraries

| What                                    | Where                                                      | Source                                                             | Terms                                                |
| --------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Adhan, which works out the prayer times | The [`adhan`](https://www.npmjs.com/package/adhan) package | [adhan-js](https://github.com/batoulapps/adhan-js), by Batoul Apps | MIT; the licence comes with the package as `LICENSE` |

## Images

| What                                  | Where     | Source                                                                                                       | Terms                              |
| ------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Placeholder app icon and splash image | `assets/` | The default template of [`create-expo-app`](https://github.com/expo/expo/tree/main/packages/create-expo-app) | MIT, © 650 Industries, Inc. (Expo) |

These placeholders will be replaced with Inabah's own icon.
