import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ArabicText } from "@/components/arabic-text";
import { DraftLabel } from "@/components/draft-label";
import type { Line, LineUse, ReviewStatus } from "@/content/schema";
import { firstWord, type WordsShown } from "@/practice/help-levels";
import { useColors } from "@/theme/use-colors";

const SHOW = "Show the words";

type Props = {
  line: Line;
  use: Omit<LineUse, "line">;
  /** Which time it is being said, from 1, while the follow-along plays it. */
  saying?: number;
  /** How much of the words to show. */
  shown?: WordsShown;
  /** Called when hidden words are asked for. */
  onReveal?: () => void;
};

/**
 * Words said in a step: when and how many times, then the Arabic, its
 * transliteration and its meaning. All of it wraps, so nothing is cut off.
 * Hidden words keep their room, so nothing moves when they are shown.
 */
export function PrayerLine({
  line,
  use,
  saying,
  shown = "all",
  onReveal,
}: Props) {
  const colors = useColors();
  const { cue, repeat = 1 } = use;
  const { arabic, transliteration, meaning } = line;
  // One label for the whole line while all of it is a draft; otherwise each
  // draft text has its own, so a reviewed one isn't taken for a draft.
  const texts = [cue, arabic, transliteration, meaning];
  const allDrafts = texts.every((text) => text?.status !== "reviewed");
  const label = (status: ReviewStatus) =>
    allDrafts ? null : <DraftLabel status={status} />;

  const transliterationStyle = [styles.transliteration, { color: colors.text }];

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
            <View>
              {/* Keeps its room while the count is over it, so nothing on
                  the line moves. */}
              <Text
                style={[
                  styles.repeat,
                  { color: colors.primary },
                  saying != null && styles.hidden,
                ]}
              >
                Say {repeat} times
              </Text>
              {saying != null && (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.repeat,
                    styles.count,
                    { color: colors.primary },
                  ]}
                >
                  {saying} of {repeat}
                </Text>
              )}
            </View>
          )}
        </View>
      )}
      {cue != null && label(cue.status)}
      <Covered
        cover={
          shown === "none" && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={SHOW}
              onPress={onReveal}
              style={styles.reveal}
            >
              <Text style={[styles.meaning, { color: colors.textMuted }]}>
                Say it from memory
              </Text>
              <Text style={[styles.show, { color: colors.primary }]}>
                {SHOW}
              </Text>
            </Pressable>
          )
        }
      >
        <View style={styles.words}>
          <Covered
            cover={
              shown === "first" && (
                <ArabicText>{firstWord(arabic.text)}</ArabicText>
              )
            }
          >
            <ArabicText>{arabic.text}</ArabicText>
          </Covered>
          {label(arabic.status)}
          <Covered
            cover={
              shown === "first" && (
                <Text style={transliterationStyle}>
                  {firstWord(transliteration.text)}
                </Text>
              )
            }
          >
            <Text style={transliterationStyle}>{transliteration.text}</Text>
          </Covered>
          {label(transliteration.status)}
          <Covered
            cover={
              shown === "first" && (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={12}
                  onPress={onReveal}
                >
                  <Text style={[styles.show, { color: colors.primary }]}>
                    {SHOW}
                  </Text>
                </Pressable>
              )
            }
          >
            <Text style={[styles.meaning, { color: colors.text }]}>
              {meaning.text}
            </Text>
          </Covered>
          {label(meaning.status)}
        </View>
      </Covered>
      {allDrafts && <DraftLabel status="draft" />}
    </View>
  );
}

type CoveredProps = {
  /** What to show instead, or false to show the children. */
  cover: ReactNode | false;
  children: ReactNode;
};

/** Shows something in place of its children, which keep their room. */
function Covered({ cover, children }: CoveredProps) {
  const isCovered = cover !== false;
  return (
    <View>
      <View aria-hidden={isCovered} style={isCovered && styles.hidden}>
        {children}
      </View>
      {isCovered && <View style={styles.cover}>{cover}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  words: {
    gap: 4,
  },
  cover: {
    ...StyleSheet.absoluteFill,
  },
  reveal: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  show: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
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
  hidden: {
    opacity: 0,
  },
  count: {
    position: "absolute",
    right: 0,
    top: 0,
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
