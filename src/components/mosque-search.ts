/**
 * The address that opens the phone's maps app with a search for mosques near
 * the phone. It holds no location: the maps app uses its own.
 */
export function mosqueSearchUrl(os: string): string {
  // Any maps app on Android can open "geo:"; 0,0 means no place is given.
  // On iOS the link opens Apple Maps, or a browser if Maps was removed.
  return os === "android"
    ? "geo:0,0?q=mosque"
    : "https://maps.apple.com/?q=mosque";
}
