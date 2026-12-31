import { Pressable, StyleSheet, Text, View } from "react-native";

import { findLine } from "@/content/prayers";
import type { Line } from "@/content/schema";
import type { WordGroup } from "@/content/word-groups";
import { useColors } from "@/theme/use-colors";

import { PrayerLine } from "./prayer-line";

type Props = {
  groups: WordGroup[];
  known: ReadonlySet<string>;
  onChange: (id: string, known: boolean) => void;
};

/** The words of the prayer in groups, each line with a box to tick. */
export function WordList({ groups, known, onChange }: Props) {
  const colors = useColors();
  return groups.map((group) => (
    <View key={group.title} style={styles.group}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {group.title}
      </Text>
      <View
        style={[
          styles.lines,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {group.lines.map((id, index) => (
          <View
            key={id}
            style={
              index > 0 && {
                borderTopColor: colors.border,
                borderTopWidth: StyleSheet.hairlineWidth,
              }
            }
          >
            <WordRow
              line={findLine(id)}
              known={known.has(id)}
              onChange={(isKnown) => onChange(id, isKnown)}
            />
          </View>
        ))}
      </View>
    </View>
  ));
}

type RowProps = {
  line: Line;
  known: boolean;
  onChange: (known: boolean) => void;
};

function WordRow({ line, known, onChange }: RowProps) {
  const colors = useColors();
  const toggle = () => onChange(!known);
  return (
    // Tapping anywhere on the line ticks it. For a screen reader, the box and
    // each text are separate, so that the Arabic is read out as Arabic.
    <Pressable
      accessible={false}
      onPress={toggle}
      android_ripple={{ color: colors.border }}
      style={styles.row}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`I know: ${line.transliteration.text}`}
        accessibilityState={{ checked: known }}
        onPress={toggle}
        style={styles.tick}
      >
        <View
          style={[
            styles.box,
            {
              backgroundColor: known ? colors.primary : colors.surface,
              borderColor: known ? colors.primary : colors.textMuted,
            },
          ]}
        >
          {known && (
            <Text
              allowFontScaling={false}
              style={[styles.mark, { color: colors.surface }]}
            >
              ✓
            </Text>
          )}
        </View>
      </Pressable>
      <View style={styles.words}>
        <PrayerLine line={line} use={{}} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    lineHeight: 28,
  },
  lines: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
  },
  // A large area to tap around a small box.
  tick: {
    alignItems: "center",
    paddingTop: 34,
    width: 52,
  },
  box: {
    alignItems: "center",
    borderRadius: 6,
    borderWidth: 2,
    height: 26,
    justifyContent: "center",
    width: 26,
  },
  mark: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
  },
  words: {
    flex: 1,
    marginLeft: -16,
  },
});
