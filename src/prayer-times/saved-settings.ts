import {
  asrOptions,
  calculationMethods,
  defaultPrayerTimeSettings,
  highLatitudeRules,
  timeNames,
  type CalculationMethodName,
  type PrayerTimeSettings,
  type TimeName,
} from "./settings";

/** What someone has chosen for working out prayer times. */
export type SavedPrayerTimeSettings = Omit<PrayerTimeSettings, "method"> & {
  /** A method, or the one suggested for the location's country. */
  method: CalculationMethodName | "suggested";
};

export const defaultSavedPrayerTimeSettings: SavedPrayerTimeSettings = {
  ...defaultPrayerTimeSettings,
  method: "suggested",
};

/** The most minutes a time can be moved, either way. */
export const MAX_ADJUSTMENT = 60;

// The countries each method is for, from adhan's guide to its methods
// (https://github.com/batoulapps/adhan-js/blob/master/METHODS.md) and
// PrayTimes.org's (https://praytimes.org/docs/methods). Only countries they
// name, or in the Arabian Peninsula, are here. Others get the Muslim World
// League's method.
const countriesByMethod: Partial<Record<CalculationMethodName, string[]>> = {
  MoonsightingCommittee: ["GB", "US", "CA"],
  Karachi: ["PK", "IN", "BD", "AF"],
  UmmAlQura: ["SA", "BH", "OM", "YE"],
  Dubai: ["AE"],
  Kuwait: ["KW"],
  Qatar: ["QA"],
  Egyptian: ["EG", "SY", "LB"],
  Singapore: ["SG", "MY", "ID"],
  Turkey: ["TR"],
  Tehran: ["IR"],
};

/** The method suggested for a country, by its two-letter code. */
export function suggestedMethod(
  countryCode: string | null,
): CalculationMethodName {
  const found = calculationMethods.find(
    (method) =>
      countryCode != null && countriesByMethod[method]?.includes(countryCode),
  );
  return found ?? defaultPrayerTimeSettings.method;
}

/** The settings to work out times with, for a location in a country. */
export function resolvePrayerTimeSettings(
  saved: SavedPrayerTimeSettings,
  countryCode: string | null,
): PrayerTimeSettings {
  return {
    ...saved,
    method:
      saved.method === "suggested"
        ? suggestedMethod(countryCode)
        : saved.method,
  };
}

function isOneOf(values: readonly string[], value: unknown): boolean {
  return typeof value === "string" && values.includes(value);
}

/** Whether a value read from storage is settings this version can use. */
export function isSavedPrayerTimeSettings(
  value: unknown,
): value is SavedPrayerTimeSettings {
  if (typeof value !== "object" || value === null) return false;
  const saved = value as Record<keyof SavedPrayerTimeSettings, unknown>;
  return (
    (saved.method === "suggested" ||
      isOneOf(calculationMethods, saved.method)) &&
    isOneOf(asrOptions, saved.asr) &&
    isOneOf(highLatitudeRules, saved.highLatitudeRule) &&
    typeof saved.adjustments === "object" &&
    saved.adjustments !== null &&
    Object.entries(saved.adjustments).every(
      ([name, minutes]) =>
        isOneOf(timeNames, name) &&
        Number.isInteger(minutes) &&
        Math.abs(minutes) <= MAX_ADJUSTMENT,
    )
  );
}

/** The settings with one time moved by some minutes, within the limit. */
export function withAdjustment(
  saved: SavedPrayerTimeSettings,
  name: TimeName,
  minutes: number,
): SavedPrayerTimeSettings {
  const limited = Math.max(-MAX_ADJUSTMENT, Math.min(MAX_ADJUSTMENT, minutes));
  const { [name]: _, ...others } = saved.adjustments;
  return {
    ...saved,
    adjustments: limited === 0 ? others : { ...others, [name]: limited },
  };
}

/** Whether these are the settings someone who has changed nothing has. */
export function isDefault(saved: SavedPrayerTimeSettings): boolean {
  return (
    saved.method === defaultSavedPrayerTimeSettings.method &&
    saved.asr === defaultSavedPrayerTimeSettings.asr &&
    saved.highLatitudeRule ===
      defaultSavedPrayerTimeSettings.highLatitudeRule &&
    Object.keys(saved.adjustments).length === 0
  );
}
