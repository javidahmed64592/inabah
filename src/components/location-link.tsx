import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { describeLocation } from "@/location/saved-location";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** The saved location, if there is one, and a link to choose or change it. */
export function LocationLink() {
  const colors = useColors();
  const { location } = useSettings().settings;
  return (
    <View>
      {location != null && (
        <Text style={[styles.place, { color: colors.text }]}>
          {describeLocation(location)}
        </Text>
      )}
      <Link href="/location" style={[styles.link, { color: colors.primary }]}>
        <Text>
          {location == null ? "Choose a location" : "Change location"}
        </Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    fontSize: 16,
    lineHeight: 24,
  },
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
