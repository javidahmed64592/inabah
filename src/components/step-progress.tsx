import { Pressable, StyleSheet, Text, View } from "react-native";

import type { PrayerStep } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

import { rakahName, rakahParts } from "./rakah-names";

type Props = {
  steps: PrayerStep[];
  /** The step showing, from 0. */
  current: number;
  onSelect: (index: number) => void;
};

/**
 * A bar with a segment for each step, split into the rakahs and the closing.
 * Tapping a segment goes to its step; tapping a part's name goes to the start
 * of it, which is easier to hit. The bar never changes size.
 */
export function StepProgress({ steps, current, onSelect }: Props) {
  const colors = useColors();
  return (
    <View style={styles.bar}>
      {rakahParts(steps).map((part) => {
        const name = rakahName(part.rakah);
        const isCurrent =
          current >= part.start && current < part.start + part.steps.length;
        return (
          <View key={part.start} style={{ flex: part.steps.length }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Go to the start: ${name}`}
              onPress={() => onSelect(part.start)}
              style={styles.name}
            >
              {/* The rakah is also written in full size above the title, so
                  this can stop growing before it no longer fits. */}
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.nameText,
                  { color: isCurrent ? colors.primary : colors.textMuted },
                ]}
              >
                {name}
              </Text>
            </Pressable>
            <View style={styles.segments}>
              {part.steps.map((step, offset) => {
                const index = part.start + offset;
                return (
                  <Pressable
                    key={step.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Step ${index + 1}, ${name}: ${step.title}`}
                    accessibilityState={{ selected: index === current }}
                    onPress={() => onSelect(index)}
                    style={styles.segment}
                  >
                    <View
                      style={[
                        styles.line,
                        {
                          backgroundColor:
                            index === current
                              ? colors.mat
                              : index < current
                                ? colors.primary
                                : colors.border,
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Lined up at the bottom, so the segments are level when a name wraps.
  bar: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 10,
  },
  name: {
    justifyContent: "flex-end",
    minHeight: 32,
  },
  // The same weight whether current or not, so nothing moves.
  nameText: {
    fontSize: 13,
    fontWeight: "600",
  },
  segments: {
    flexDirection: "row",
  },
  // Tall and touching each other, so a thumb can hit them; the line inside
  // is thin.
  segment: {
    flex: 1,
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 1.5,
  },
  line: {
    borderRadius: 4,
    height: 8,
  },
});
