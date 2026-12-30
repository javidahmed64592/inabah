import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  calculatePrayerTimes,
  type CalendarDate,
  type Location,
} from "@/prayer-times/calculate";
import {
  formatDate,
  formatDateShort,
  formatTime,
  isSameDate,
} from "@/prayer-times/dates";
import {
  formatHijri,
  formatHijriShort,
  isRamadan,
  toHijri,
  type HijriShift,
} from "@/prayer-times/hijri";
import { timeLabels } from "@/prayer-times/labels";
import { timeNames, type PrayerTimeSettings } from "@/prayer-times/settings";
import { useColors } from "@/theme/use-colors";

type Props = {
  location: Location;
  settings: PrayerTimeSettings;
  hijriShift: HijriShift;
  dates: CalendarDate[];
  today: CalendarDate;
  uses24HourClock: boolean;
  /** Called with the date of a row that is tapped. */
  onSelect: (date: CalendarDate) => void;
};

// How far the table goes into the screen's 20-point margin on each side, so
// that seven columns fit a small phone.
const BLEED = 16;
const DATE_WIDTH = 54;
const TIME_WIDTH = 42;

/** The times of several days, a row for each, with Ramadan shaded. */
export function PrayerTimesTable({
  location,
  settings,
  hijriShift,
  dates,
  today,
  uses24HourClock,
  onSelect,
}: Props) {
  const colors = useColors();
  const { width, fontScale } = useWindowDimensions();
  // With large text the table is wider than the screen, and scrolls sideways.
  const tableWidth = Math.max(
    width - 2 * (20 - BLEED),
    (DATE_WIDTH + TIME_WIDTH * timeNames.length) * fontScale,
  );

  return (
    <ScrollView horizontal style={styles.scroll}>
      <View
        style={[
          styles.table,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            width: tableWidth,
          },
        ]}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.row}
        >
          <Text style={[styles.heading, styles.date, { color: colors.text }]}>
            Date
          </Text>
          {timeNames.map((name) => (
            <Text
              key={name}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[styles.heading, styles.time, { color: colors.text }]}
            >
              {timeLabels[name]}
            </Text>
          ))}
        </View>
        {dates.map((date) => {
          const times = calculatePrayerTimes(location, date, settings);
          const hijri = toHijri(date, hijriShift);
          const isToday = isSameDate(date, today);
          const clocks = timeNames.map((name) => {
            const time = times[name];
            return time == null
              ? "No time"
              : formatTime(time, location.timeZone, uses24HourClock);
          });
          const color = isToday ? colors.primary : colors.text;
          const weight = isToday && styles.today;
          const label = [
            isToday ? `Today, ${formatDate(date)}` : formatDate(date),
            hijri != null && formatHijri(hijri),
            ...timeNames.map(
              (name, index) => `${timeLabels[name]} ${clocks[index]}`,
            ),
          ];
          return (
            <Pressable
              key={date.day}
              accessibilityRole="button"
              accessibilityLabel={label.filter(Boolean).join(", ")}
              accessibilityHint="Shows this day"
              onPress={() => onSelect(date)}
              style={[
                styles.row,
                styles.day,
                { borderTopColor: colors.border },
                isRamadan(hijri) && { backgroundColor: colors.accentSurface },
              ]}
            >
              <View style={styles.date}>
                <Text style={[styles.text, weight, { color }]}>
                  {formatDateShort(date)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.hijri,
                    {
                      color: isRamadan(hijri)
                        ? colors.accent
                        : colors.textMuted,
                    },
                  ]}
                >
                  {hijri == null ? "" : formatHijriShort(hijri)}
                </Text>
              </View>
              {timeNames.map((name, index) => (
                <Text
                  key={name}
                  style={[
                    styles.text,
                    styles.time,
                    weight,
                    {
                      color:
                        name === "sunrise" && !isToday
                          ? colors.textMuted
                          : color,
                    },
                  ]}
                >
                  {/* The columns' names make am and pm clear. */}
                  {times[name] == null
                    ? "–"
                    : clocks[index].replace(/ [ap]m$/, "")}
                </Text>
              ))}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginHorizontal: -BLEED,
  },
  table: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 48,
  },
  day: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  date: {
    flexBasis: 0,
    flexGrow: DATE_WIDTH,
    paddingLeft: 6,
  },
  time: {
    flexBasis: 0,
    flexGrow: TIME_WIDTH,
    textAlign: "center",
  },
  heading: {
    fontSize: 10.5,
    letterSpacing: -0.3,
    fontWeight: "600",
  },
  text: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    lineHeight: 18,
  },
  today: {
    fontWeight: "700",
  },
  hijri: {
    fontSize: 11,
    lineHeight: 16,
  },
});
