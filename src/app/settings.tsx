import { Link } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CalculationLink } from "@/components/calculation-link";
import { ChoiceList, type Choice } from "@/components/choice-list";
import { Credits } from "@/components/credits";
import { LocationLink } from "@/components/location-link";
import { NotificationsLink } from "@/components/notifications-link";
import { hasLearnToPray } from "@/release";
import type { SettingKey, Settings } from "@/storage/settings";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

const schools: Choice<Settings["school"]>[] = [
  { value: "hanafi", label: "Hanafi" },
];

const themes: Choice<Settings["theme"]>[] = [
  { value: "system", label: "Same as the phone" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** The app's settings, opened with the gear at the top of every tab. */
export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, changeSetting } = useSettings();

  async function change<K extends SettingKey>(key: K, value: Settings[K]) {
    try {
      await changeSetting(key, value);
    } catch {
      // A message on the screen would move what is below it.
      Alert.alert(
        "Setting not saved",
        "Inabah couldn't save that setting. Please try again.",
      );
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      {hasLearnToPray && (
        <ChoiceList
          title="School of law"
          choices={schools}
          selected={settings.school}
          onSelect={(school) => change("school", school)}
          note="The guidance follows the Hanafi school. Other schools will be added."
        />
      )}
      <ChoiceList
        title="Theme"
        choices={themes}
        selected={settings.theme}
        onSelect={(theme) => change("theme", theme)}
      />
      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Location
        </Text>
        <LocationLink />
      </View>
      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Prayer times
        </Text>
        <CalculationLink />
        <NotificationsLink />
      </View>
      <Credits />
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
          <Link
            href="/figure-check"
            style={[styles.link, { color: colors.primary }]}
          >
            <Text>Developer: check prayer figure</Text>
          </Link>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
  section: {
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
