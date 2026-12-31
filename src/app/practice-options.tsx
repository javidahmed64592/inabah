import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceList, type Choice } from "@/components/choice-list";
import type { Pace } from "@/practice/follow-along";
import type { HelpLevel } from "@/practice/help-levels";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

const helpChoices: Choice<HelpLevel>[] = [
  { value: "all", label: "Everything" },
  {
    value: "known",
    label: "Hide the lines I know",
    detail: "The ones you ticked in Words of the prayer.",
  },
  { value: "first", label: "First word only" },
  {
    value: "none",
    label: "Position only",
    detail: "The figure, what to do, and when to speak.",
  },
];

const paceChoices: Choice<Pace>[] = [
  { value: "slow", label: "Slow" },
  { value: "steady", label: "Steady" },
];

/** How much the practice screen shows, and how fast it plays. */
export default function PracticeOptionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, changeSetting } = useSettings();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <ChoiceList
        title="Words to show"
        choices={helpChoices}
        selected={settings.practiceHelp}
        onSelect={(level) => {
          changeSetting("practiceHelp", level).catch(() => {});
        }}
        note="If you get stuck, tap Show the words in place of any hidden line. It shows them for that step only."
      />
      <ChoiceList
        title="Pace when playing"
        choices={paceChoices}
        selected={settings.practicePace}
        onSelect={(pace) => {
          changeSetting("practicePace", pace).catch(() => {});
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 24,
    padding: 20,
  },
});
