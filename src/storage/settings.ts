import { schools, type School } from "@/content/schools";

import type { Db } from "./db";

/** Every setting, with the values it can take. */
export type Settings = {
  /** The school of law the guidance follows. Only Hanafi so far. */
  school: School;
  /** Light or dark, or follow the system. */
  theme: "system" | "light" | "dark";
};

export type SettingKey = keyof Settings;

/** What each setting is until the person changes it. */
export const defaultSettings: Settings = {
  school: "hanafi",
  theme: "system",
};

const allowedValues: { [K in SettingKey]: readonly Settings[K][] } = {
  school: schools,
  theme: ["system", "light", "dark"],
};

function isSettingKey(key: string): key is SettingKey {
  return Object.hasOwn(allowedValues, key);
}

function isAllowed<K extends SettingKey>(
  key: K,
  value: unknown,
): value is Settings[K] {
  return (allowedValues[key] as readonly unknown[]).includes(value);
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
    throw new Error(`${String(value)} isn't a value of the ${key} setting.`);
  }
  await db.run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    [key, JSON.stringify(value)],
  );
}
