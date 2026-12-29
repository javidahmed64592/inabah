import { useCalendars } from "expo-localization";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { CalculationLink } from "@/components/calculation-link";
import { DatePicker } from "@/components/date-picker";
import { useNow } from "@/components/use-now";
import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type Location,
} from "@/prayer-times/calculate";
import {
  addDays,
  formatTime,
  formatTimeLeft,
  isSameDate,
} from "@/prayer-times/dates";
import { asrLabels, methodLabels, timeLabels } from "@/prayer-times/labels";
import { prayersNow, type PrayerOnDate } from "@/prayer-times/now";
import {
  timeNames,
  type PrayerTimeSettings,
  type TimeName,
} from "@/prayer-times/settings";
import { useColors } from "@/theme/use-colors";

type Props = { location: Location; settings: PrayerTimeSettings };

/** The next prayer, and the times of a day: today, until another is picked. */
export function PrayerTimesDay({ location, settings }: Props) {
  const colors = useColors();
  const uses24HourClock = useCalendars()[0].uses24hourClock ?? true;
  const now = useNow();
  // Null follows today, so the screen moves on at midnight.
  const [picked, setPicked] = useState<CalendarDate | null>(null);

  const { today, current, next } = prayersNow(location, now, settings);
  const date = picked ?? today;
  const times = calculatePrayerTimes(location, date, settings);
  const isToday = isSameDate(date, today);

  const show = (chosen: CalendarDate) =>
    setPicked(isSameDate(chosen, today) ? null : chosen);
  const clock = (time: Date) =>
    formatTime(time, location.timeZone, uses24HourClock);
  const isShown = (prayer: PrayerOnDate | null, name: TimeName) =>
    prayer?.name === name && isSameDate(prayer.date, date);

  return (
    <>
      {next != null && (
        <View
          accessible
          style={[styles.next, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.nextLabel, { color: colors.background }]}>
            Next prayer
          </Text>
          <Text style={[styles.nextPrayer, { color: colors.background }]}>
            {timeLabels[next.name]} {clock(next.time)}
          </Text>
          <Text style={[styles.nextLabel, { color: colors.background }]}>
            {isSameDate(dateInTimeZone(next.time, location.timeZone), today)
              ? ""
              : "Tomorrow, "}
            in {formatTimeLeft(now, next.time)}
          </Text>
        </View>
      )}
      <View style={styles.days}>
        <DayButton
          label="Previous day"
          symbol="‹"
          onPress={() => show(addDays(date, -1))}
        />
        <View style={styles.date}>
          <DatePicker date={date} onChange={show} />
        </View>
        <DayButton
          label="Next day"
          symbol="›"
          onPress={() => show(addDays(date, 1))}
        />
      </View>
      {/* Always there, so nothing moves when another day is shown. */}
      <View style={styles.today}>
        {isToday ? (
          <Text style={[styles.text, { color: colors.textMuted }]}>Today</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicked(null)}
            style={styles.todayButton}
          >
            <Text style={[styles.text, { color: colors.primary }]}>
              Back to today
            </Text>
          </Pressable>
        )}
      </View>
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
                {time == null ? "No time" : clock(time)}
                {isNextDay && " (next day)"}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.note, { color: colors.textMuted }]}>
        Method: {methodLabels[settings.method].label}. Asr:{" "}
        {asrLabels[settings.asr].label}. Your mosque&apos;s times may differ.
      </Text>
      <CalculationLink />
      {timeNames.some((name) => times[name] == null) && (
        <Text style={[styles.note, { color: colors.textMuted }]}>
          The sun doesn&apos;t rise or set as usual here on this date, so some
          times can&apos;t be worked out. Ask a local mosque which times to use.
        </Text>
      )}
    </>
  );
}

type DayButtonProps = { label: string; symbol: string; onPress: () => void };

function DayButton({ label, symbol, onPress }: DayButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.dayButton}
    >
      <Text style={[styles.symbol, { color: colors.primary }]}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  next: {
    borderRadius: 12,
    gap: 4,
    padding: 16,
  },
  nextLabel: {
    fontSize: 16,
    lineHeight: 24,
  },
  nextPrayer: {
    fontSize: 28,
    fontWeight: "600",
  },
  days: {
    alignItems: "center",
    flexDirection: "row",
  },
  date: {
    alignItems: "center",
    flex: 1,
  },
  dayButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    minWidth: 48,
  },
  symbol: {
    fontSize: 32,
    lineHeight: 36,
  },
  today: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  todayButton: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
  },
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
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
