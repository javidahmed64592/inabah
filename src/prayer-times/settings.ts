/**
 * The calculation methods on offer, by adhan's names for them. adhan's
 * `Other` is left out: its angles are zero until someone sets their own.
 */
export const calculationMethods = [
  "MuslimWorldLeague",
  "Egyptian",
  "Karachi",
  "UmmAlQura",
  "Dubai",
  "MoonsightingCommittee",
  "NorthAmerica",
  "Kuwait",
  "Qatar",
  "Singapore",
  "Tehran",
  "Turkey",
] as const;
export type CalculationMethodName = (typeof calculationMethods)[number];

/**
 * When Asr starts: once a shadow is twice the length of its object, plus its
 * noon shadow (`hanafi`), or once it is the same length plus its noon shadow
 * (`standard`, the earlier time the other Sunni schools use).
 */
export const asrOptions = ["hanafi", "standard"] as const;
export type AsrOption = (typeof asrOptions)[number];

/**
 * How early Fajr and how late Isha can be where the night is short.
 * `automatic` is the rule adhan recommends for the latitude: a seventh of the
 * night more than 48 degrees from the equator, otherwise half of it.
 */
export const highLatitudeRules = [
  "automatic",
  "middleOfTheNight",
  "seventhOfTheNight",
  "twilightAngle",
] as const;
export type HighLatitudeRuleName = (typeof highLatitudeRules)[number];

/** The times of a day, in order. Sunrise isn't a prayer: Fajr ends then. */
export const timeNames = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const;
export type TimeName = (typeof timeNames)[number];

export type PrayerTimeSettings = {
  method: CalculationMethodName;
  asr: AsrOption;
  highLatitudeRule: HighLatitudeRuleName;
  /** Minutes to add to a time, or take away if negative. */
  adjustments: Partial<Record<TimeName, number>>;
};

export const defaultPrayerTimeSettings: PrayerTimeSettings = {
  method: "MuslimWorldLeague",
  asr: "hanafi",
  highLatitudeRule: "automatic",
  adjustments: {},
};
