import { StyleSheet, Text, View } from "react-native";

import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type Location,
} from "@/prayer-times/calculate";
import { formatTime, isSameDate } from "@/prayer-times/dates";
import { timeLabels } from "@/prayer-times/labels";
import type { PrayerOnDate } from "@/prayer-times/now";
import {
  timeNames,
  type PrayerTimeSettings,
  type TimeName,
} from "@/prayer-times/settings";
import { useColors } from "@/theme/use-colors";

type Props = {
  location: Location;
  settings: PrayerTimeSettings;
  date: CalendarDate;
  /** The current and next prayers, marked if they are on this date. */
  current: PrayerOnDate | null;
  next: PrayerOnDate | null;
  uses24HourClock: boolean;
};

/** The times of one day. */
export function PrayerTimesDay({
  location,
  settings,
  date,
  current,
  next,
  uses24HourClock,
}: Props) {
  const colors = useColors();
  const times = calculatePrayerTimes(location, date, settings);
  const isShown = (prayer: PrayerOnDate | null, name: TimeName) =>
    prayer?.name === name && isSameDate(prayer.date, date);

  return (
    <View
      style={[
        styles.times,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {timeNames.map((name, index) => {
        const time = times[name];
        const tag = isShown(current, name)
          ? "Now"
          : isShown(next, name)
            ? "Next"
            : null;
        const color =
          tag != null
            ? colors.primary
            : name === "sunrise"
              ? colors.textMuted
              : colors.text;
        const text = [
          styles.text,
          { color },
          tag != null && styles.highlighted,
        ];
        const isNextDay =
          time != null &&
          !isSameDate(dateInTimeZone(time, location.timeZone), date);
        return (
          <View
            key={name}
            accessible
            style={[
              styles.time,
              index > 0 && {
                borderTopColor: colors.border,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Text style={[text, styles.name]}>{timeLabels[name]}</Text>
            {tag != null && (
              <Text style={[styles.tag, { color, borderColor: color }]}>
                {tag}
              </Text>
            )}
            <Text style={text}>
              {time == null
                ? "No time"
                : formatTime(time, location.timeZone, uses24HourClock)}
              {isNextDay && " (next day)"}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  times: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  time: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  name: {
    flex: 1,
  },
  highlighted: {
    fontWeight: "700",
  },
  tag: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
    lineHeight: 18,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
});
