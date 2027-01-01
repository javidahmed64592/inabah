import { firstScreen } from "@/release";

/**
 * Expo Router asks this which screen to open when the app starts, and when a
 * link opens it. Without a link, the address is the root ("inabah:///"), which
 * has no screen when Learn to Pray is left out.
 */
export function redirectSystemPath({ path }: { path: string }): string {
  const isRoot = /^(?:[a-z][a-z0-9+.-]*:)?\/*(?:\?.*)?$/i.test(path);
  return isRoot ? firstScreen : path;
}
