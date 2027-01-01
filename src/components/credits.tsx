import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { quranSources } from "@/content/quran";
import { useColors } from "@/theme/use-colors";

const { arabic, translation } = quranSources;

/** What a source's terms ask to be shown with it, by the source's address. */
export const sourceNotices: Record<string, string | undefined> = {
  [arabic.url]: arabic.credit,
};

/**
 * The credits that the terms of the bundled texts ask for: Tanzil's notice,
 * with a link to its site, and the translation. THIRD_PARTY.md has them too.
 */
export function Credits() {
  const colors = useColors();
  const body = [styles.body, { color: colors.textMuted }];
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        Credits
      </Text>
      <Text style={body}>Arabic Qur&apos;an text: {arabic.credit}</Text>
      <Link
        href="https://tanzil.net"
        style={[styles.link, { color: colors.primary }]}
      >
        <Text>tanzil.net</Text>
      </Link>
      <Text style={body}>
        English meaning of the Qur&apos;an: {translation.credit}
      </Text>
    </View>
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
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
