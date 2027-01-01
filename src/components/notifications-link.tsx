import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { describePrayers } from "@/notifications/prayer-notifications";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** Which prayers have a notification, as a link to where they are chosen. */
export function NotificationsLink() {
  const colors = useColors();
  const { prayerNotifications } = useSettings().settings;
  return (
    <Link
      href="/notifications"
      style={[styles.link, { color: colors.primary }]}
    >
      <Text>Prayer notifications: {describePrayers(prayerNotifications)}</Text>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
