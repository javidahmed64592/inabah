import { schools, type School } from "@/content/schools";
import { isSavedLocation, type SavedLocation } from "@/location/saved-location";
import { isPrayerList } from "@/notifications/prayer-notifications";
import { hijriShifts, type HijriShift } from "@/prayer-times/hijri";
import type { PrayerName } from "@/prayer-times/now";
import {
  defaultSavedPrayerTimeSettings,
  isSavedPrayerTimeSettings,
  type SavedPrayerTimeSettings,
} from "@/prayer-times/saved-settings";

import { paces, type Pace } from "@/practice/follow-along";
import { helpLevels, type HelpLevel } from "@/practice/help-levels";

import type { Db } from "./db";

/** Every setting, with the values it can take. */
export type Settings = {
  /** The school of law the guidance follows. Only Hanafi so far. */
  school: School;
  /** Light or dark, or follow the system. */
  theme: "system" | "light" | "dark";
  /** Where prayer times are for. Null until the person chooses. */
  location: SavedLocation | null;
  /** How prayer times are worked out. */
  prayerTimes: SavedPrayerTimeSettings;
  /** The prayers with a notification when their time begins. */
  prayerNotifications: PrayerName[];
  /** How many days later than calculated Hijri months start. */
  hijriShift: HijriShift;
  /** How many fasts there were to make up before any were recorded here. */
  earlierFasts: number;
  /** The id of the prayer to practise. */
  practicePrayer: string;
  /** The id of the step last shown when practising the prayer. */
  practiceStep: string | null;
  /** How fast the prayer's follow-along goes. */
  practicePace: Pace;
  /** How much of the words the practice screen shows. */
  practiceHelp: HelpLevel;
};

export const MAX_EARLIER_FASTS = 99999;

export type SettingKey = keyof Settings;

/** What each setting is until the person changes it. */
export const defaultSettings: Settings = {
  school: "hanafi",
  theme: "system",
  location: null,
  prayerTimes: defaultSavedPrayerTimeSettings,
  prayerNotifications: [],
  hijriShift: 0,
  earlierFasts: 0,
  practicePrayer: "fajr",
  practiceStep: null,
  practicePace: "slow",
  practiceHelp: "all",
};

function isOneOf(values: readonly unknown[]) {
  return (value: unknown) => values.includes(value);
}

/** Whether a value is one each setting can take. */
const checks: Record<SettingKey, (value: unknown) => boolean> = {
  school: isOneOf(schools),
  theme: isOneOf(["system", "light", "dark"]),
  location: (value) => value === null || isSavedLocation(value),
  prayerTimes: isSavedPrayerTimeSettings,
  prayerNotifications: isPrayerList,
  hijriShift: isOneOf(hijriShifts),
  earlierFasts: (value) =>
    Number.isInteger(value) &&
    Number(value) >= 0 &&
    Number(value) <= MAX_EARLIER_FASTS,
  // The practice screen shows the first prayer if there is no such prayer.
  practicePrayer: (value) => typeof value === "string",
  // It starts from the beginning if there is no such step.
  practiceStep: (value) => value === null || typeof value === "string",
  practicePace: isOneOf(paces),
  practiceHelp: isOneOf(helpLevels),
};

function isSettingKey(key: string): key is SettingKey {
  return Object.hasOwn(checks, key);
}

function isAllowed<K extends SettingKey>(
  key: K,
  value: unknown,
): value is Settings[K] {
  return checks[key](value);
}

/**
 * Every setting. A setting never saved, or saved with a value this version
 * of the app doesn't know, is its default.
 */
export async function getSettings(db: Db): Promise<Settings> {
  const rows = await db.all<{ key: string; value: string }>(
    "SELECT key, value FROM settings",
  );
  const settings: Settings = { ...defaultSettings };
  for (const { key, value } of rows) {
    if (!isSettingKey(key)) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      continue;
    }
    if (isAllowed(key, parsed)) {
      (settings as Record<SettingKey, unknown>)[key] = parsed;
    }
  }
  return settings;
}

/** Saves one setting. */
export async function setSetting<K extends SettingKey>(
  db: Db,
  key: K,
  value: Settings[K],
): Promise<void> {
  if (!isAllowed(key, value)) {
    // Leaves out the value, which could say where someone is.
    throw new Error(`That isn't a value of the ${key} setting.`);
  }
  await db.run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    [key, JSON.stringify(value)],
  );
}
