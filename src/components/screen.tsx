import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useColors } from "@/theme/use-colors";

type Props = {
  title: string;
  children?: ReactNode;
};

/** A tab's screen: its title, then its content, scrolling when it is long. */
export function Screen({ title, children }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          {title}
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A paragraph of body text on a screen. */
export function Body({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <Text style={[styles.body, { color: colors.textMuted }]}>{children}</Text>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 12,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "600",
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
});
