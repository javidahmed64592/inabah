import type {
  AsrOption,
  CalculationMethodName,
  HighLatitudeRuleName,
  TimeName,
} from "./settings";

type Label = { label: string; detail?: string };

export const timeLabels: Record<TimeName, string> = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

/** Each method's name, and where it is used. */
export const methodLabels: Record<CalculationMethodName, Label> = {
  MuslimWorldLeague: {
    label: "Muslim World League",
    detail: "Europe and the Far East",
  },
  Egyptian: {
    label: "Egyptian General Authority of Survey",
    detail: "Egypt, Syria and Lebanon",
  },
  Karachi: {
    label: "University of Islamic Sciences, Karachi",
    detail: "Pakistan, India, Bangladesh and Afghanistan",
  },
  UmmAlQura: {
    label: "Umm al-Qura University, Makkah",
    detail:
      "Saudi Arabia and its neighbours. In Ramadan, add 30 minutes to Isha below.",
  },
  Dubai: { label: "Dubai", detail: "United Arab Emirates" },
  MoonsightingCommittee: {
    label: "Moonsighting Committee",
    detail: "United Kingdom and North America",
  },
  NorthAmerica: {
    label: "Islamic Society of North America",
    detail: "United States and Canada",
  },
  Kuwait: { label: "Kuwait", detail: "Kuwait" },
  Qatar: { label: "Qatar", detail: "Qatar" },
  Singapore: {
    label: "Singapore",
    detail: "Singapore, Malaysia and Indonesia",
  },
  Tehran: { label: "University of Tehran", detail: "Iran" },
  Turkey: {
    label: "Diyanet, Turkey",
    detail: "Turkey only, and approximate",
  },
};

export const asrLabels: Record<AsrOption, Label> = {
  hanafi: { label: "Hanafi", detail: "Later" },
  standard: { label: "Shafi, Maliki and Hanbali", detail: "Earlier" },
};

export const highLatitudeLabels: Record<HighLatitudeRuleName, Label> = {
  automatic: { label: "Suggested for this location" },
  middleOfTheNight: { label: "Half of the night" },
  seventhOfTheNight: { label: "A seventh of the night" },
  twilightAngle: {
    label: "By the method's angle",
    detail: "About a third of the night",
  },
};
