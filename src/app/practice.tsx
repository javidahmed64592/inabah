import { Stack, useIsFocused, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { PrayerPractice } from "@/components/prayer-practice";
import { Body } from "@/components/screen";
import { useKnownLines } from "@/components/use-known-lines";
import { findPrayer } from "@/content/prayers";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** The two-rakah prayer of the chosen school of law, to practise. */
export default function PracticeScreen() {
  const isFocused = useIsFocused();
  const { settings, changeSetting } = useSettings();
  const { known } = useKnownLines();
  const prayer = findPrayer(settings.school, "two-rakah");
  if (prayer == null) {
    return (
      <ScrollView contentContainerStyle={styles.none}>
        <Body>There is no prayer guide for this school of law yet.</Body>
      </ScrollView>
    );
  }
  return (
    <>
      <Stack.Screen options={{ headerRight: () => <OptionsButton /> }} />
      {/* Nothing until the ticks are read, so known lines never flash up. */}
      {known != null && (
        <PrayerPractice
          prayer={prayer}
          initialStep={settings.practiceStep}
          pace={settings.practicePace}
          help={settings.practiceHelp}
          known={known}
          isFocused={isFocused}
          onStepChange={(id) => {
            // If the place can't be saved, practice carries on without it.
            changeSetting("practiceStep", id).catch(() => {});
          }}
        />
      )}
    </>
  );
}

function OptionsButton() {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Changes the words shown and the pace"
      onPress={() => router.push("/practice-options")}
      style={styles.options}
    >
      <Text
        maxFontSizeMultiplier={1.3}
        style={[styles.optionsText, { color: colors.primary }]}
      >
        Options
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  none: {
    padding: 20,
  },
  options: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 8,
  },
  optionsText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
