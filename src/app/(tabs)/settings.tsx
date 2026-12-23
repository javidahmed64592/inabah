import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { Body, Screen } from "@/components/screen";
import { useColors } from "@/theme/use-colors";

export default function SettingsScreen() {
  const colors = useColors();
  return (
    <Screen title="Settings">
      <Body>Your settings will be here.</Body>
      {__DEV__ && (
        <>
          <Link
            href="/arabic-check"
            style={[styles.link, { color: colors.primary }]}
          >
            <Text>Developer: check Arabic text</Text>
          </Link>
          <Link
            href="/storage-check"
            style={[styles.link, { color: colors.primary }]}
          >
            <Text>Developer: check saved data</Text>
          </Link>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
