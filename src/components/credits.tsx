import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme/use-colors";

const TANZIL_NOTICE =
  "Tanzil Quran Text (Uthmani, Version 1.1). Copyright © 2007-2026 Tanzil Project. License: Creative Commons Attribution 3.0. Verbatim copies may be shared, but changing the text is not allowed.";

/** What a source's terms ask to be shown with it, by the source's address. */
export const sourceNotices: Record<string, string | undefined> = {
  "https://tanzil.net": TANZIL_NOTICE,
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
      <Text style={body}>Arabic Qur&apos;an text: {TANZIL_NOTICE}</Text>
      <Link
        href="https://tanzil.net"
        style={[styles.link, { color: colors.primary }]}
      >
        <Text>tanzil.net</Text>
      </Link>
      <Text style={body}>
        English meaning of the Qur&apos;an: Marmaduke Pickthall, The Meaning of
        the Glorious Koran (1930).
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
