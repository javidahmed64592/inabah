import { Pressable, StyleSheet, Text, View } from "react-native";

import { fastLabels } from "@/components/fast-mark";
import type { FastKind } from "@/storage/fasts";
import { useColors } from "@/theme/use-colors";

type Props = {
  /** What is recorded for the day, or null for nothing. */
  recorded: FastKind | null;
  inRamadan: boolean;
  /** Whether the recorded fasts are still being read. */
  isLoading: boolean;
  /** Whether the day is still to come, when there is nothing to record yet. */
  isFuture: boolean;
  onRecord: (kind: FastKind | null) => void;
};

/** Records a day's fast, changes it or clears it. */
export function FastPicker({
  recorded,
  inRamadan,
  isLoading,
  isFuture,
  onRecord,
}: Props) {
  const colors = useColors();
  // Fasts are owed for days in Ramadan and made up on other days. What is
  // already recorded is always offered, even if the Hijri dates have moved.
  const other =
    recorded === "toMakeUp" || recorded === "madeUp"
      ? recorded
      : inRamadan
        ? "toMakeUp"
        : "madeUp";
  const canRecord = !isLoading && (!isFuture || recorded != null);

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: colors.textMuted }]}>Your fast</Text>
      {/* The same height either way, so choosing another date moves nothing. */}
      {canRecord ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Your fast"
          style={[styles.box, { borderColor: colors.border }]}
        >
          {([null, "fasted", other] as const).map((kind) => {
            const checked = kind === recorded;
            return (
              <Pressable
                key={kind ?? "none"}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                onPress={() => {
                  if (!checked) onRecord(kind);
                }}
                style={[
                  styles.choice,
                  checked && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[
                    styles.label,
                    { color: checked ? colors.background : colors.text },
                  ]}
                >
                  {kind == null ? "Not set" : fastLabels[kind]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={[styles.box, { borderColor: colors.border }]}>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.later, { color: colors.textMuted }]}
          >
            {isLoading ? "" : "You can record this when the day comes"}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 4,
    marginTop: 12,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
  },
  box: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    height: 48,
    overflow: "hidden",
  },
  choice: {
    alignItems: "center",
    alignSelf: "stretch",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  // The same weight whether chosen or not, so the names don't move.
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
  later: {
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 12,
    textAlign: "center",
  },
});
