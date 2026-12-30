import { Pressable, StyleSheet, Text, View } from "react-native";

import { FastMark, FastMarkKey, fastLabels } from "@/components/fast-mark";
import { FastPicker } from "@/components/fast-picker";
import type { CalendarDate } from "@/prayer-times/calculate";
import {
  formatDate,
  formatDateShort,
  isSameDate,
  weekdayName,
} from "@/prayer-times/dates";
import { isRamadan, toHijri, type HijriShift } from "@/prayer-times/hijri";
import { dateKey, type FastKind, type Fasts } from "@/storage/fasts";
import { useColors } from "@/theme/use-colors";

type Props = {
  dates: CalendarDate[];
  /** The date chosen, one of the week's. */
  date: CalendarDate;
  today: CalendarDate;
  hijriShift: HijriShift;
  /** Null until they are read. */
  fasts: Fasts | null;
  onSelect: (date: CalendarDate) => void;
  onRecord: (date: CalendarDate, kind: FastKind | null) => void;
};

/** A week's fasts, a day beside the next, and a place to record the chosen day's. */
export function FastWeek({
  dates,
  date,
  today,
  hijriShift,
  fasts,
  onSelect,
  onRecord,
}: Props) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.week}>
        {dates.map((day) => {
          const fast = fasts?.get(dateKey(day));
          const isToday = isSameDate(day, today);
          const isChosen = isSameDate(day, date);
          const color = isChosen
            ? colors.background
            : isToday
              ? colors.primary
              : colors.text;
          const label = [
            "Fast",
            isToday && "Today",
            formatDate(day),
            fast != null && fastLabels[fast],
          ];
          return (
            <Pressable
              key={day.day}
              accessibilityRole="button"
              accessibilityLabel={label.filter(Boolean).join(", ")}
              accessibilityState={{ selected: isChosen }}
              onPress={() => onSelect(day)}
              style={[
                styles.day,
                isRamadan(toHijri(day, hijriShift)) && {
                  backgroundColor: colors.accentSurface,
                },
                isChosen && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[
                  styles.weekday,
                  { color: isChosen ? colors.background : colors.textMuted },
                ]}
              >
                {weekdayName(day)}
              </Text>
              <Text
                style={[
                  styles.number,
                  (isToday || isChosen) && styles.bold,
                  { color },
                ]}
              >
                {day.day}
              </Text>
              {/* In the corner, so marking a day moves nothing. */}
              {fast != null && (
                <View style={styles.mark}>
                  <FastMark
                    kind={fast}
                    color={isChosen ? colors.background : colors.primary}
                  />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <FastMarkKey />
      <View style={styles.picker}>
        <FastPicker
          date={date}
          today={today}
          hijriShift={hijriShift}
          fasts={fasts}
          title={`Your fast, ${formatDateShort(date)}`}
          onRecord={onRecord}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // As wide as the week's table above it.
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -16,
    overflow: "hidden",
  },
  week: {
    flexDirection: "row",
  },
  day: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 52,
  },
  weekday: {
    fontSize: 11,
    lineHeight: 16,
  },
  number: {
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    lineHeight: 20,
  },
  bold: {
    fontWeight: "700",
  },
  mark: {
    position: "absolute",
    right: 2,
    top: 3,
  },
  picker: {
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
});
