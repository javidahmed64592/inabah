import {
  getForegroundPermissionsAsync,
  requestForegroundPermissionsAsync,
  watchHeadingAsync,
  type LocationHeadingObject,
  type LocationSubscription,
} from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

export type Compass =
  | { status: "starting" }
  /**
   * `heading` is where the top of the phone points, from true north. `poor`
   * is true when the phone says that it may be well out.
   */
  | { status: "reading"; heading: number; poor: boolean }
  /** `canAskAgain` is false once only the phone's settings can allow it. */
  | { status: "not-allowed"; canAskAgain: boolean }
  /** The compass works, but not the place it needs to find true north. */
  | { status: "no-true-north" }
  /** Nothing from the compass: the phone may not have one. */
  | { status: "no-reading" }
  /** The app can't read the compass on this version of Android. */
  | { status: "unsupported" };

/** How long to wait for a reading before saying that there is none. */
export const WAIT_IN_MS = 5000;

/**
 * expo-location's accuracy goes from 0 (none) to 3 (high). At 1 (low), an
 * iPhone's reading may be up to 50 degrees out.
 */
const LOW_ACCURACY = 1;

/** What expo-location gives as `trueHeading` when it doesn't know it. */
const NO_TRUE_HEADING = -1;

/** Android 12, the first to give apps the GPS's approximate location. */
const ANDROID_12 = 31;

/**
 * expo-location asks Android for the GPS's last location when the compass
 * starts. Before Android 12 that fails without the precise location, which
 * this app never asks for, and could fail again, uncaught, each time the app
 * is reopened. So the compass is never started there.
 */
function isSupported(): boolean {
  return Platform.OS !== "android" || Number(Platform.Version) >= ANDROID_12;
}

/**
 * The phone's compass, read only while `active`. It needs permission for the
 * location, to correct magnetic north to true north; `allow` asks for it.
 */
export function useCompass(active: boolean): {
  compass: Compass;
  allow: () => Promise<void>;
} {
  const [compass, setCompass] = useState<Compass>({ status: "starting" });
  // Goes up to start again, since the permission may have changed.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setAttempt((count) => count + 1);
    });
    return () => subscription.remove();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let waited = false;
    let hasMagneticNorth = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscription: LocationSubscription | undefined;

    const showProblem = () =>
      setCompass({
        status: hasMagneticNorth ? "no-true-north" : "no-reading",
      });

    const onHeading = ({ trueHeading, accuracy }: LocationHeadingObject) => {
      if (stopped) return;
      if (trueHeading === NO_TRUE_HEADING) {
        // Expected at first, until the phone knows roughly where it is.
        hasMagneticNorth = true;
        if (waited) showProblem();
        return;
      }
      clearTimeout(timer);
      // Android gives just below 0 for some directions near north.
      setCompass({
        status: "reading",
        heading: (trueHeading + 360) % 360,
        poor: accuracy <= LOW_ACCURACY,
      });
    };

    const start = async () => {
      try {
        const permission = await getForegroundPermissionsAsync();
        if (stopped) return;
        if (!isSupported()) {
          setCompass({ status: "unsupported" });
          return;
        }
        if (!permission.granted) {
          setCompass({
            status: "not-allowed",
            canAskAgain: permission.canAskAgain,
          });
          return;
        }
        timer = setTimeout(() => {
          waited = true;
          showProblem();
        }, WAIT_IN_MS);
        const started = await watchHeadingAsync(onHeading, () => {
          if (!stopped) setCompass({ status: "no-reading" });
        });
        if (stopped) started.remove();
        else subscription = started;
      } catch {
        clearTimeout(timer);
        // Not logged, as the error could say where the phone is.
        if (!stopped) setCompass({ status: "no-reading" });
      }
    };
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      subscription?.remove();
      // An old reading would be wrong by the time the compass is read again.
      setCompass({ status: "starting" });
    };
  }, [active, attempt]);

  const allow = useCallback(async () => {
    try {
      await requestForegroundPermissionsAsync();
    } catch {
      // Starting again shows what is allowed now, whatever went wrong.
    }
    setAttempt((count) => count + 1);
  }, []);

  return { compass, allow };
}
