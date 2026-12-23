import { Redirect } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ArabicText } from "@/components/arabic-text";
import { DraftLabel } from "@/components/draft-label";
import type { ReviewStatus } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

type Sample = typeof import("@/content/samples/arabic-check.json");

// Loaded only in development builds, so the sample, which is a draft, isn't
// in a release build at all: Metro drops code behind `__DEV__` from them.
const sample: Sample | null = __DEV__
  ? require("@/content/samples/arabic-check.json")
  : null;

// For developers: shows a long verse with many marks, at two sizes, to check
// Arabic renders with every mark and without clipping, including at the
// largest system font size. Only in development builds.
export default function ArabicCheckScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  if (sample == null) {
    return <Redirect href="/" />;
  }
  const { surah, ayah } = sample.source.reference;
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <DraftLabel status={sample.status as ReviewStatus} />
      <ArabicText>{sample.text}</ArabicText>
      <ArabicText size={34}>{sample.text}</ArabicText>
      <Text style={[styles.source, { color: colors.textMuted }]}>
        Qur&apos;an {surah}:{ayah}. Source: {sample.source.name}, Tanzil
        Project, tanzil.net.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 24,
    padding: 20,
  },
  source: {
    fontSize: 14,
    lineHeight: 20,
  },
});
