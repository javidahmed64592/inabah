import { StyleSheet, Text, View } from "react-native";

import { ArabicText } from "@/components/arabic-text";
import { DraftLabel } from "@/components/draft-label";
import type { Line, LineUse, ReviewStatus } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

type Props = {
  line: Line;
  use: Omit<LineUse, "line">;
};

/**
 * Words said in a step: when and how many times, then the Arabic, its
 * transliteration and its meaning. All of it wraps, so nothing is cut off.
 */
export function PrayerLine({ line, use }: Props) {
  const colors = useColors();
  const { cue, repeat = 1 } = use;
  const { arabic, transliteration, meaning } = line;
  // One label for the whole line while all of it is a draft; otherwise each
  // draft text has its own, so a reviewed one isn't taken for a draft.
  const texts = [cue, arabic, transliteration, meaning];
  const allDrafts = texts.every((text) => text?.status !== "reviewed");
  const label = (status: ReviewStatus) =>
    allDrafts ? null : <DraftLabel status={status} />;

  return (
    <View style={styles.line}>
      {(cue != null || repeat > 1) && (
        <View style={styles.when}>
          {cue != null && (
            <Text style={[styles.cue, { color: colors.textMuted }]}>
              {cue.text.charAt(0).toUpperCase() + cue.text.slice(1)}
            </Text>
          )}
          {repeat > 1 && (
            <Text style={[styles.repeat, { color: colors.primary }]}>
              Say {repeat} times
            </Text>
          )}
        </View>
      )}
      {cue != null && label(cue.status)}
      <ArabicText>{arabic.text}</ArabicText>
      {label(arabic.status)}
      <Text style={[styles.transliteration, { color: colors.text }]}>
        {transliteration.text}
      </Text>
      {label(transliteration.status)}
      <Text style={[styles.meaning, { color: colors.text }]}>
        {meaning.text}
      </Text>
      {label(meaning.status)}
      {allDrafts && <DraftLabel status="draft" />}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    gap: 4,
    padding: 16,
  },
  when: {
    columnGap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cue: {
    fontSize: 16,
    lineHeight: 24,
  },
  repeat: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
  transliteration: {
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
  },
  meaning: {
    fontSize: 16,
    lineHeight: 24,
  },
});
