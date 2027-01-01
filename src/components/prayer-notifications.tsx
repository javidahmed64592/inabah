import { useCalendars } from "expo-localization";
import {
  clearLastNotificationResponse,
  useLastNotificationResponse,
} from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import {
  DAYS_AHEAD,
  replacePrayerNotifications,
} from "@/notifications/phone-notifications";
import {
  planPrayerNotifications,
  PRAYER_ID_PREFIX,
} from "@/notifications/prayer-notifications";
import { resolvePrayerTimeSettings } from "@/prayer-times/saved-settings";
import { useSettings } from "@/storage/settings-provider";

/**
 * Keeps the phone's prayer notifications up to date: when the app starts or is
 * opened again, and when a setting they depend on changes. Shows nothing.
 */
export function PrayerNotifications() {
  const { location, prayerTimes, prayerNotifications } = useSettings().settings;
  const uses24HourClock = useCalendars()[0].uses24hourClock ?? true;

  useEffect(() => {
    const update = () => {
      // Nothing is said if it fails: it is tried again the next time the app
      // is opened. Not logged, as the error could say where someone is.
      replacePrayerNotifications(
        planPrayerNotifications({
          prayers: prayerNotifications,
          location,
          settings: resolvePrayerTimeSettings(
            prayerTimes,
            location?.countryCode ?? null,
          ),
          now: new Date(),
          days: DAYS_AHEAD,
          uses24HourClock,
        }),
      ).catch(() => {});
    };
    update();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => subscription.remove();
  }, [location, prayerTimes, prayerNotifications, uses24HourClock]);

  useOpenPrayerTimes();
  return null;
}

/** Shows Prayer Times when a prayer notification is tapped. */
function useOpenPrayerTimes() {
  const router = useRouter();
  const response = useLastNotificationResponse();
  const tapped = response?.notification.request.identifier;

  useEffect(() => {
    if (!tapped?.startsWith(PRAYER_ID_PREFIX)) return;
    router.dismissTo("/prayer-times");
    // Or the same tap would count again the next time the app starts.
    clearLastNotificationResponse();
  }, [router, tapped]);
}
