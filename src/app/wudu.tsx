import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GuideSteps } from "@/components/guide-steps";
import { Body } from "@/components/screen";
import { findGuide } from "@/content/guides";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** The wudu guide of the chosen school of law, step by step. */
export default function WuduScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { school } = useSettings().settings;
  const guide = findGuide(school, "wudu");
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      {guide == null ? (
        <Body>There is no wudu guide for this school of law yet.</Body>
      ) : (
        <>
          <Body>The washing before prayer, in order.</Body>
          <GuideSteps guide={guide} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
});
