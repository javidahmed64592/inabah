import {
  defaultSavedPrayerTimeSettings,
  isDefault,
  MAX_ADJUSTMENT,
  resolvePrayerTimeSettings,
  suggestedMethod,
  withAdjustment,
} from "@/prayer-times/saved-settings";

test.each([
  ["GB", "MoonsightingCommittee"],
  ["US", "MoonsightingCommittee"],
  ["PK", "Karachi"],
  ["SA", "UmmAlQura"],
  ["AE", "Dubai"],
  ["QA", "Qatar"],
  ["KW", "Kuwait"],
  ["EG", "Egyptian"],
  ["MY", "Singapore"],
  ["TR", "Turkey"],
  ["IR", "Tehran"],
  ["FR", "MuslimWorldLeague"],
  [null, "MuslimWorldLeague"],
])("the method suggested for %s is %s", (countryCode, method) => {
  expect(suggestedMethod(countryCode)).toBe(method);
});

test("the suggestion follows the country until a method is chosen", () => {
  const saved = defaultSavedPrayerTimeSettings;
  expect(resolvePrayerTimeSettings(saved, "GB").method).toBe(
    "MoonsightingCommittee",
  );
  expect(resolvePrayerTimeSettings(saved, "PK").method).toBe("Karachi");

  const chosen = { ...saved, method: "Egyptian" as const };
  expect(resolvePrayerTimeSettings(chosen, "GB").method).toBe("Egyptian");
});

test("adjustments are limited, and back at 0 count as unchanged", () => {
  const later = withAdjustment(defaultSavedPrayerTimeSettings, "fajr", 2);
  expect(later.adjustments).toEqual({ fajr: 2 });
  expect(isDefault(later)).toBe(false);
  expect(isDefault(withAdjustment(later, "fajr", 0))).toBe(true);
  expect(withAdjustment(later, "isha", 500).adjustments).toEqual({
    fajr: 2,
    isha: MAX_ADJUSTMENT,
  });
});
