import { Pressable, StyleSheet, Text } from "react-native";

import type { Pace } from "@/practice/follow-along";
import { useColors } from "@/theme/use-colors";

const names: Record<Pace, string> = { slow: "Slow", steady: "Steady" };

type Props = { pace: Pace; onChange: (pace: Pace) => void };

/** The follow-along's pace, in the practice screen's header. Tap to swap it. */
export function PaceButton({ pace, onChange }: Props) {
  const colors = useColors();
  const other = pace === "slow" ? "steady" : "slow";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pace: ${names[pace]}`}
      accessibilityHint={`Changes it to ${names[other]}`}
      onPress={() => onChange(other)}
      style={styles.button}
    >
      <Text
        maxFontSizeMultiplier={1.3}
        style={[styles.text, { color: colors.primary }]}
      >
        Pace: {names[pace]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 8,
  },
  text: {
    fontSize: 16,
    fontWeight: "600",
  },
});
