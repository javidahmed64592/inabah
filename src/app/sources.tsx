import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SourceList } from "@/components/source-list";
import { sourcesAndReview } from "@/content/sources";
import { useColors } from "@/theme/use-colors";

// The content comes with the app, so this never changes while it runs.
const content = sourcesAndReview();

/** Where all the religious text comes from, and what has been reviewed. */
export default function SourcesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <SourceList content={content} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
});
