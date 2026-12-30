import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, Text } from "react-native";

import type { CalendarDate } from "@/prayer-times/calculate";
import { formatDate } from "@/prayer-times/dates";
import { useColors } from "@/theme/use-colors";

type Props = {
  date: CalendarDate;
  /** What to show instead of the date, such as its month. Android only. */
  label?: string;
  onChange: (date: CalendarDate) => void;
};

/** The date shown, which opens the phone's own calendar to pick another. */
export function DatePicker({
  date,
  label = formatDate(date),
  onChange,
}: Props) {
  const colors = useColors();
  // The phone's calendar works in the phone's time zone. Noon exists on every
  // date, unlike midnight, which some clock changes skip.
  const picker = {
    value: new Date(date.year, date.month - 1, date.day, 12),
    mode: "date" as const,
    onValueChange: (_: unknown, picked: Date) =>
      onChange({
        year: picked.getFullYear(),
        month: picked.getMonth() + 1,
        day: picked.getDate(),
      }),
  };

  if (Platform.OS === "ios") {
    return (
      <DateTimePicker
        {...picker}
        accessibilityLabel={label}
        accentColor={colors.primary}
        display="compact"
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens a calendar"
      onPress={() => DateTimePickerAndroid.open(picker)}
      style={styles.button}
    >
      {/* One line, so that a long date doesn't push the times down. */}
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[styles.text, { color: colors.primary }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: "center",
    minHeight: 48,
  },
  text: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});
