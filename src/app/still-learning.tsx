import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LearningHelp } from "@/components/learning-help";
import { Body } from "@/components/screen";
import { findGuide } from "@/content/guides";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** What to say in prayer while still learning Al-Fatihah. */
export default function StillLearningScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { school } = useSettings().settings;
  const guide = findGuide(school, "learning-fatihah");
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      {guide == null ? (
        <Body>There is no help for this school of law yet.</Body>
      ) : (
        <LearningHelp guide={guide} />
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
