import { useCalendars } from "expo-localization";
import { StyleSheet, Text, View } from "react-native";

import { useNow } from "@/components/use-now";
import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type Location,
} from "@/prayer-times/calculate";
import { formatTime } from "@/prayer-times/dates";
import { timeLabels } from "@/prayer-times/labels";
import { timeNames, type PrayerTimeSettings } from "@/prayer-times/settings";
import { useColors } from "@/theme/use-colors";

type Props = {
  location: Location;
  settings: PrayerTimeSettings;
  /** Today, unless given. */
  date?: CalendarDate;
};

/** The times of a day in a small space. */
export function TimesPreview({ location, settings, date }: Props) {
  const colors = useColors();
  const uses24HourClock = useCalendars()[0].uses24hourClock ?? true;
  const today = dateInTimeZone(useNow(), location.timeZone);
  const times = calculatePrayerTimes(location, date ?? today, settings);
  return (
    <View style={styles.times}>
      {timeNames.map((name) => {
        const time = times[name];
        return (
          <View key={name} accessible style={styles.time}>
            <Text style={[styles.name, { color: colors.textMuted }]}>
              {timeLabels[name]}
            </Text>
            <Text style={[styles.clock, { color: colors.text }]}>
              {time == null
                ? "No time"
                : formatTime(time, location.timeZone, uses24HourClock)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  times: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
  },
  time: {
    width: "33.33%",
  },
  name: {
    fontSize: 14,
    lineHeight: 20,
  },
  clock: {
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
    lineHeight: 24,
  },
});
