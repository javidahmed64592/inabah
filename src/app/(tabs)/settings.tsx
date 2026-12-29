import { Link } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { ChoiceList, type Choice } from "@/components/choice-list";
import { Credits } from "@/components/credits";
import { LocationLink } from "@/components/location-link";
import { Screen } from "@/components/screen";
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

export default function SettingsScreen() {
  const colors = useColors();
  const { settings, changeSetting } = useSettings();
  const [saveFailed, setSaveFailed] = useState(false);

  async function change<K extends SettingKey>(key: K, value: Settings[K]) {
    setSaveFailed(false);
    try {
      await changeSetting(key, value);
    } catch {
      setSaveFailed(true);
    }
  }

  return (
    <Screen title="Settings">
      <ChoiceList
        title="School of law"
        choices={schools}
        selected={settings.school}
        onSelect={(school) => change("school", school)}
        note="The guidance follows the Hanafi school. Other schools will be added."
      />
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
      {saveFailed && (
        <Text
          accessibilityRole="alert"
          style={[styles.error, { color: colors.mat }]}
        >
          Inabah couldn&apos;t save that setting. Please try again.
        </Text>
      )}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  error: {
    fontSize: 16,
    lineHeight: 24,
  },
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
