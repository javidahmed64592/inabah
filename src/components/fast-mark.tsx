import { StyleSheet, Text, View } from "react-native";

import type { FastKind } from "@/storage/fasts";
import { useColors } from "@/theme/use-colors";

export const fastLabels: Record<FastKind, string> = {
  fasted: "Fasted",
  toMakeUp: "To make up",
  madeUp: "Make-up fast",
};

type Props = { kind: FastKind; color: string };

/** A small mark for a recorded fast: a dot, or a ring if it is to be made up. */
export function FastMark({ kind, color }: Props) {
  return (
    <View
      style={[
        styles.mark,
        { borderColor: color },
        kind !== "toMakeUp" && { backgroundColor: color },
      ]}
    />
  );
}

/** What the marks in the calendar mean. */
export function FastMarkKey() {
  const colors = useColors();
  const text = [styles.text, { color: colors.textMuted }];
  return (
    <View style={styles.key}>
      <View style={styles.item}>
        <FastMark kind="fasted" color={colors.primary} />
        <Text style={text}>{fastLabels.fasted}</Text>
      </View>
      <View style={styles.item}>
        <FastMark kind="toMakeUp" color={colors.primary} />
        <Text style={text}>{fastLabels.toMakeUp}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    borderRadius: 4,
    borderWidth: 1.5,
    height: 8,
    width: 8,
  },
  key: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "center",
    paddingVertical: 8,
  },
  item: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
  },
});
