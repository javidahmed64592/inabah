import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppHeader } from "@/components/app-header";
import { useColors } from "@/theme/use-colors";

type Props = {
  title: string;
  children?: ReactNode;
};

/** A tab's screen: the app header, which stays put, then its content, scrolling when it is long. */
export function Screen({ title, children }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safeArea, { backgroundColor: colors.surface }]}
    >
      <AppHeader title={title} />
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
      >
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
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
});
