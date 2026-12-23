import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getKnownLines, setLineKnown } from "@/storage/known-lines";
import { databaseVersion } from "@/storage/migrations";
import { getSettings, setSetting, type Settings } from "@/storage/settings";
import type { Db } from "@/storage/db";
import { useDb } from "@/storage/storage-provider";
import { useColors } from "@/theme/use-colors";

const SAMPLE_LINE = "storage-check-sample";
const THEMES: Settings["theme"][] = ["system", "light", "dark"];

type Saved = { version: number; theme: Settings["theme"]; known: boolean };

async function readSaved(db: Db): Promise<Saved> {
  const [version, settings, known] = await Promise.all([
    databaseVersion(db),
    getSettings(db),
    getKnownLines(db),
  ]);
  return { version, theme: settings.theme, known: known.has(SAMPLE_LINE) };
}

// For developers: changes saved data, to check it is still there after the
// app is closed and opened again. Only in development builds. The theme
// setting is saved but not used yet.
export default function StorageCheckScreen() {
  const db = useDb();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    readSaved(db).then(setSaved);
  }, [db]);

  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  if (saved == null) {
    return null;
  }

  const nextTheme = THEMES[(THEMES.indexOf(saved.theme) + 1) % THEMES.length];
  const text = [styles.text, { color: colors.text }];
  const button = [styles.button, { borderColor: colors.primary }];
  const buttonText = [styles.text, { color: colors.primary }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <Text style={text}>Database version: {saved.version}</Text>
      <Text style={text}>Theme setting: {saved.theme}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          await setSetting(db, "theme", nextTheme);
          setSaved(await readSaved(db));
        }}
        style={button}
      >
        <Text style={buttonText}>Save theme as {nextTheme}</Text>
      </Pressable>
      <Text style={text}>
        Sample line: {saved.known ? "known" : "not known"}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          await setLineKnown(db, SAMPLE_LINE, !saved.known);
          setSaved(await readSaved(db));
        }}
        style={button}
      >
        <Text style={buttonText}>
          {saved.known ? "Untick" : "Tick"} the sample line
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    padding: 20,
  },
  text: {
    fontSize: 16,
  },
  button: {
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
