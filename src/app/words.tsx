import { ScrollView, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body } from "@/components/screen";
import { useKnownLines } from "@/components/use-known-lines";
import { WordList } from "@/components/word-list";
import { wordGroups } from "@/content/word-groups";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** The words of the prayer, to tick once known. */
export default function WordsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { school } = useSettings().settings;
  const { known, changeKnown } = useKnownLines();
  const groups = wordGroups(school);
  const ids = groups.flatMap((group) => group.lines);
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      {/* Nothing until the ticks are read, so they don't appear late. */}
      {known != null && (
        <>
          <Body>Tick a line once you can say it without looking.</Body>
          {/* Counts only the lines shown here, not every id ever ticked. */}
          <Text style={[styles.count, { color: colors.text }]}>
            {ids.filter((id) => known.has(id)).length} of {ids.length} lines
            known
          </Text>
          <WordList groups={groups} known={known} onChange={changeKnown} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    padding: 16,
  },
  count: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
});
