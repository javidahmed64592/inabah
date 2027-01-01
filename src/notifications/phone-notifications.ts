import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getExactAlarmPermissionsAsync,
  getPermissionsAsync,
  requestExactAlarmPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from "expo-notifications";
import { Platform } from "react-native";

import {
  PRAYER_ID_PREFIX,
  type PlannedNotification,
} from "./prayer-notifications";

/**
 * How many days of prayer notifications the phone is given at a time. iOS
 * keeps only 64 notifications waiting: ten days of five prayers leaves room
 * for others.
 */
export const DAYS_AHEAD = Platform.OS === "ios" ? 10 : 30;

const SECOND_IN_MS = 1000;
const CHANNEL_ID = "prayer-times";

// Without this, a notification doesn't show while the app is open.
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Android's own settings for the app list the channel by this name. */
async function makeChannel() {
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: "Prayer times",
    importance: AndroidImportance.DEFAULT,
  });
}

/** Whether the phone lets the app show notifications. */
export async function canNotify(): Promise<boolean> {
  return (await getPermissionsAsync()).granted;
}

/** Asks to show notifications, unless already allowed. */
export async function askToNotify(): Promise<boolean> {
  // Android 13 and later don't ask until there is a channel.
  await makeChannel();
  const permission = await requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true },
  });
  return permission.granted;
}

/**
 * Whether notifications arrive at the exact time. Without this, Android holds
 * them back when it is saving battery. Always true on iOS.
 */
export async function canNotifyOnTime(): Promise<boolean> {
  return (await getExactAlarmPermissionsAsync()).granted;
}

/** Opens Android's setting for exact times. */
export async function askToNotifyOnTime(): Promise<void> {
  await requestExactAlarmPermissionsAsync();
}

let latest = 0;
let working: Promise<void> = Promise.resolve();

/**
 * Makes the phone's waiting prayer notifications the planned ones, leaving any
 * other kind alone. Every one is set again, even if it hasn't changed: Android
 * drops them without a word when the app is force stopped or exact times are
 * turned off. A newer plan takes over from one still being set.
 */
export function replacePrayerNotifications(
  plan: readonly PlannedNotification[],
): Promise<void> {
  const turn = ++latest;
  const run = async () => {
    if (turn !== latest) return;
    const planned = new Set(plan.map(({ id }) => id));
    for (const { identifier } of await getAllScheduledNotificationsAsync()) {
      if (identifier.startsWith(PRAYER_ID_PREFIX) && !planned.has(identifier)) {
        await cancelScheduledNotificationAsync(identifier);
      }
    }
    if (plan.length === 0) return;
    await makeChannel();
    for (const { id, title, body, time } of plan) {
      if (turn !== latest) return;
      // One whose time has come since it was planned can't be set on iOS.
      if (time.getTime() <= Date.now() + SECOND_IN_MS) continue;
      await scheduleNotificationAsync({
        identifier: id,
        content: { title, body },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: time,
          channelId: CHANNEL_ID,
        },
      });
    }
  };
  // One at a time, whether or not the last one worked.
  working = working.then(run, run);
  return working;
}
