import {
  Accuracy,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  hasServicesEnabledAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";

import { nearestCity, type Coordinates } from "./cities";
import type { SavedLocation } from "./saved-location";
import { knownTimeZone, phoneTimeZone } from "./time-zones";

export type PhoneLocationResult =
  | { status: "found"; location: SavedLocation }
  /** `canAskAgain` is false once only the phone's settings can allow it. */
  | { status: "refused"; canAskAgain: boolean }
  /** Location is turned off for the whole phone. */
  | { status: "off" }
  /** Allowed, but the phone couldn't tell where it is. */
  | { status: "unavailable" };

const HOUR_IN_MS = 60 * 60 * 1000;
export const TIMEOUT_IN_MS = 20_000;

/**
 * Where the phone is, asking for permission if needed. The nearest city's
 * name comes from the app's own list rather than the phone's geocoding
 * service, which would send the location to a server.
 */
export async function findPhoneLocation(): Promise<PhoneLocationResult> {
  try {
    const permission = await requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return { status: "refused", canAskAgain: permission.canAskAgain };
    }
    if (!(await hasServicesEnabledAsync())) return { status: "off" };

    const position = await currentPosition();
    const location = position && toLocation(position);
    return location == null
      ? { status: "unavailable" }
      : { status: "found", location };
  } catch {
    // Not logged, as the error could say where the phone is.
    return { status: "unavailable" };
  }
}

/** A recent position if the phone has one, or a new one; null if too slow. */
async function currentPosition(): Promise<Coordinates | null> {
  const recent = await getLastKnownPositionAsync({ maxAge: HOUR_IN_MS });
  if (recent != null) return recent.coords;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_IN_MS);
  });
  try {
    // Prayer times change by seconds over a kilometre, so rough is enough.
    const position = await Promise.race([
      getCurrentPositionAsync({ accuracy: Accuracy.Low }),
      timeout,
    ]);
    return position?.coords ?? null;
  } finally {
    clearTimeout(timer);
  }
}

/** Rounds to about a kilometre: no more than is needed is kept. */
function round(degrees: number): number {
  return Math.round(degrees * 100) / 100;
}

function toLocation(coords: Coordinates): SavedLocation | null {
  const city = nearestCity(coords);
  // The phone's own time zone is what its clock shows. The city's is only
  // for a phone set to a zone that isn't a place, such as UTC.
  const timeZone =
    phoneTimeZone() ?? (city == null ? null : knownTimeZone(city.timeZone));
  if (timeZone == null) return null;
  return {
    source: "phone",
    latitude: round(coords.latitude),
    longitude: round(coords.longitude),
    timeZone,
    city: city?.name ?? null,
    region: city?.region || null,
    countryCode: city?.countryCode ?? null,
    country: city?.country ?? null,
  };
}
