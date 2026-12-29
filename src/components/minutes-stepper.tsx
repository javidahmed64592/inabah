import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme/use-colors";

type Props = {
  label: string;
  minutes: number;
  /** The most minutes either way. */
  max: number;
  onChange: (minutes: number) => void;
};

/** A row to move a time earlier or later, a minute at a time. */
export function MinutesStepper({ label, minutes, max, onChange }: Props) {
  const colors = useColors();
  const step = (by: 1 | -1) => {
    const disabled = Math.abs(minutes + by) > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} a minute ${by > 0 ? "later" : "earlier"}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(minutes + by)}
        style={styles.button}
      >
        <Text
          style={[
            styles.symbol,
            { color: disabled ? colors.border : colors.primary },
          ]}
        >
          {by > 0 ? "+" : "−"}
        </Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {step(-1)}
      <Text
        accessibilityLabel={`${label}: ${minutes} minutes`}
        style={[styles.minutes, { color: colors.text }]}
      >
        {minutes > 0 ? `+${minutes}` : minutes < 0 ? `−${-minutes}` : "0"} min
      </Text>
      {step(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    paddingLeft: 16,
  },
  label: {
    flex: 1,
    fontSize: 16,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    minWidth: 48,
  },
  symbol: {
    fontSize: 24,
    lineHeight: 28,
  },
  // Wide enough for the longest, so the buttons stay where they are.
  minutes: {
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    minWidth: 72,
    textAlign: "center",
  },
});
