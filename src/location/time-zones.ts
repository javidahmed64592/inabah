// Zones that have only been renamed. Phones with older time zone data know
// them by the old name, and newer ones know both.
const olderNames: Record<string, string> = {
  "America/Nuuk": "America/Godthab",
  "Europe/Kyiv": "Europe/Kiev",
  "Pacific/Kanton": "Pacific/Enderbury",
};

/** Whether this phone can show times in a time zone. */
export function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * The name this phone knows a time zone by, or null if it doesn't know it:
 * its time zone data may be older than the zone.
 */
export function knownTimeZone(timeZone: string): string | null {
  if (isKnownTimeZone(timeZone)) return timeZone;
  const older = olderNames[timeZone];
  return older != null && isKnownTimeZone(older) ? older : null;
}

/**
 * The time zone the phone is set to, or null if that doesn't name a place,
 * such as `UTC` or `Etc/GMT+1`.
 */
export function phoneTimeZone(): string | null {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  if (!timeZone?.includes("/") || timeZone.startsWith("Etc/")) return null;
  return timeZone;
}
