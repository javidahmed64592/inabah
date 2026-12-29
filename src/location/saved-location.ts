import { isKnownTimeZone } from "./time-zones";

/**
 * The place prayer times and the Qibla are worked out for. It is private:
 * keep it on the phone, and never log it or put it in an error message.
 */
export type SavedLocation = {
  /** From the phone's location, or a city picked from the list. */
  source: "phone" | "city";
  latitude: number;
  longitude: number;
  /** The IANA time zone to show times in, such as `Europe/London`. */
  timeZone: string;
  /** The city, or the nearest one to the phone. Null if none is near. */
  city: string | null;
  /** The city's region, such as a state or province, if it has one. */
  region: string | null;
  /** The city's country, as a two-letter code such as `GB`. */
  countryCode: string | null;
  /** The country's name in English. */
  country: string | null;
};

function isTextOrNull(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isWithin(value: unknown, limit: number): boolean {
  return typeof value === "number" && Math.abs(value) <= limit;
}

/** Whether a value read from storage is a location this phone can use. */
export function isSavedLocation(value: unknown): value is SavedLocation {
  if (typeof value !== "object" || value === null) return false;
  const location = value as Record<keyof SavedLocation, unknown>;
  return (
    (location.source === "phone" || location.source === "city") &&
    isWithin(location.latitude, 90) &&
    isWithin(location.longitude, 180) &&
    typeof location.timeZone === "string" &&
    isKnownTimeZone(location.timeZone) &&
    isTextOrNull(location.city) &&
    isTextOrNull(location.region) &&
    isTextOrNull(location.countryCode) &&
    isTextOrNull(location.country)
  );
}

/** A location in words, such as "Leeds, United Kingdom" or "Near Leeds, …". */
export function describeLocation({
  source,
  city,
  country,
}: SavedLocation): string {
  if (city == null) return "Your phone's location";
  const place = country == null ? city : `${city}, ${country}`;
  return source === "phone" ? `Near ${place}` : place;
}
