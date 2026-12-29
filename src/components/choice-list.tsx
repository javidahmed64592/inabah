import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme/use-colors";

export type Choice<T extends string> = {
  value: T;
  label: string;
  /** A smaller line under the label, such as where a choice is used. */
  detail?: string;
};

type Props<T extends string> = {
  /** The heading above the choices, also read out as the group's name. */
  title: string;
  choices: readonly Choice<T>[];
  selected: T;
  onSelect: (value: T) => void;
  /** A line under the choices, such as why there is only one. */
  note?: string;
};

/** A heading and a list of choices, of which exactly one is selected. */
export function ChoiceList<T extends string>({
  title,
  choices,
  selected,
  onSelect,
  note,
}: Props<T>) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {title}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={[
          styles.group,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {choices.map(({ value, label, detail }, index) => {
          const checked = value === selected;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => {
                if (!checked) onSelect(value);
              }}
              android_ripple={{ color: colors.border }}
              style={[
                styles.choice,
                index > 0 && {
                  borderTopColor: colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View
                style={[
                  styles.ring,
                  { borderColor: checked ? colors.primary : colors.textMuted },
                ]}
              >
                {checked && (
                  <View
                    style={[styles.dot, { backgroundColor: colors.primary }]}
                  />
                )}
              </View>
              <View style={styles.labels}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {label}
                </Text>
                {detail != null && (
                  <Text style={[styles.note, { color: colors.textMuted }]}>
                    {detail}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      {note != null && (
        <Text style={[styles.note, { color: colors.textMuted }]}>{note}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  group: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  choice: {
    alignItems: "center",
    flexDirection: "row",
    gap: 16,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  ring: {
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  dot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  labels: {
    flexShrink: 1,
  },
  label: {
    fontSize: 16,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
