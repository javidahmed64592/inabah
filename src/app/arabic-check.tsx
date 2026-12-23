import { Redirect } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ArabicText } from "@/components/arabic-text";
import sample from "@/content/samples/arabic-check.json";
import { useColors } from "@/theme/use-colors";

// For developers: shows a long verse with many marks, at two sizes, to check
// Arabic renders with every mark and without clipping, including at the
// largest system font size. Only in development builds.
export default function ArabicCheckScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  if (!__DEV__) {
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
      <ArabicText>{sample.text}</ArabicText>
      <ArabicText size={34}>{sample.text}</ArabicText>
      <Text style={[styles.source, { color: colors.textMuted }]}>
        Qur&apos;an {surah}:{ayah}. Source: {sample.source.name}, Tanzil
        Project, tanzil.net. Status: {sample.status}.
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
