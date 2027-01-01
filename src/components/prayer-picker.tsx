import { Pressable, StyleSheet, Text, View } from "react-native";

import { rakahCount } from "@/content/prayers";
import type { Prayer } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

type Props = {
  prayers: Prayer[];
  /** The id of the prayer showing. */
  selected: string;
  onSelect: (id: string) => void;
};

/** The daily prayers in a row, with how many rakahs each has. */
export function PrayerPicker({ prayers, selected, onSelect }: Props) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Prayer to practise"
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {prayers.map((prayer) => {
        const { id, title } = prayer;
        const checked = id === selected;
        const rakahs = `${rakahCount(prayer)} rakahs`;
        const color = checked ? colors.background : colors.text;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={`${title}, ${rakahs}`}
            accessibilityState={{ checked }}
            onPress={() => {
              if (!checked) onSelect(id);
            }}
            style={[
              styles.prayer,
              checked && { backgroundColor: colors.primary },
            ]}
          >
            {/* Five have to fit side by side on a narrow phone. */}
            <Text maxFontSizeMultiplier={1.1} style={[styles.title, { color }]}>
              {title}
            </Text>
            <Text
              maxFontSizeMultiplier={1.1}
              style={[styles.rakahs, { color }]}
            >
              {rakahs}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  prayer: {
    alignItems: "center",
    // As wide as its text, then sharing what is left, so the longest fits.
    flexBasis: "auto",
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingVertical: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  rakahs: {
    fontSize: 12,
    lineHeight: 16,
  },
});
