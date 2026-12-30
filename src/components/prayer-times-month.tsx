import { Pressable, StyleSheet, Text, View } from "react-native";

import { FastMark, FastMarkKey, fastLabels } from "@/components/fast-mark";
import { FastPicker } from "@/components/fast-picker";
import { FastingLink } from "@/components/fasting-link";
import { TimesPreview } from "@/components/times-preview";
import { useFasts } from "@/components/use-fasts";
import type { CalendarDate, Location } from "@/prayer-times/calculate";
import {
  addDays,
  formatDate,
  formatDateRange,
  isSameDate,
  weekdayName,
  weekOf,
} from "@/prayer-times/dates";
import {
  formatHijri,
  formatHijriShort,
  isRamadan,
  toHijri,
  type HijriShift,
} from "@/prayer-times/hijri";
import type { PrayerTimeSettings } from "@/prayer-times/settings";
import { dateKey } from "@/storage/fasts";
import { useColors } from "@/theme/use-colors";

type Props = {
  location: Location;
  settings: PrayerTimeSettings;
  hijriShift: HijriShift;
  /** The date chosen, whose month is shown. */
  date: CalendarDate;
  today: CalendarDate;
  /** The first day of the week, from 0 for Sunday. */
  firstDay: number;
  onSelect: (date: CalendarDate) => void;
  /** Called to show the week of the chosen date. */
  onShowWeek: () => void;
};

/**
 * A calendar of a month with Hijri dates, Ramadan shaded and fasts marked, and
 * under it the chosen date's times and a place to record its fast.
 */
export function PrayerTimesMonth({
  location,
  settings,
  hijriShift,
  date,
  today,
  firstDay,
  onSelect,
  onShowWeek,
}: Props) {
  const colors = useColors();
  const { fasts, recordFast } = useFasts();
  const start = weekOf({ ...date, day: 1 }, firstDay)[0];
  // Always six weeks, the most a month needs, so what is below stays put. The
  // months before and after fill the rest.
  const weeks = Array.from({ length: 6 }, (_, week) =>
    weekOf(addDays(start, week * 7), firstDay),
  );
  const week = weekOf(date, firstDay);
  const chosenHijri = toHijri(date, hijriShift);
  const card = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  };

  return (
    <>
      <View style={[styles.card, styles.calendar, card]}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.week}
        >
          {weeks[0].map((day) => (
            <Text
              key={day.day}
              style={[styles.weekday, { color: colors.textMuted }]}
            >
              {weekdayName(day)}
            </Text>
          ))}
        </View>
        {weeks.map((days, index) => (
          <View key={index} style={styles.week}>
            {days.map((day) => {
              const hijri = toHijri(day, hijriShift);
              const isToday = isSameDate(day, today);
              const isChosen = isSameDate(day, date);
              const fast = fasts?.get(dateKey(day));
              const color = isChosen
                ? colors.background
                : isToday
                  ? colors.primary
                  : day.month === date.month
                    ? colors.text
                    : colors.textMuted;
              const label = [
                isToday && "Today",
                formatDate(day),
                hijri != null && formatHijri(hijri),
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
                    isRamadan(hijri) && {
                      backgroundColor: colors.accentSurface,
                    },
                    isChosen && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.number,
                      (isToday || isChosen) && styles.bold,
                      { color },
                    ]}
                  >
                    {day.day}
                  </Text>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[
                      styles.hijri,
                      {
                        color: isChosen
                          ? colors.background
                          : isRamadan(hijri)
                            ? colors.accent
                            : colors.textMuted,
                      },
                    ]}
                  >
                    {hijri == null
                      ? ""
                      : hijri.day === 1
                        ? formatHijriShort(hijri)
                        : hijri.day}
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
        ))}
        <FastMarkKey />
      </View>
      <View style={[styles.card, styles.chosen, card]}>
        {/* One line each, so choosing another date moves nothing. */}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.chosenDate, { color: colors.text }]}
        >
          {formatDate(date)}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.chosenHijri,
            {
              color: isRamadan(chosenHijri) ? colors.accent : colors.textMuted,
            },
          ]}
        >
          {chosenHijri == null ? "No Hijri date" : formatHijri(chosenHijri)}
        </Text>
        <TimesPreview location={location} settings={settings} date={date} />
        <FastPicker
          recorded={fasts?.get(dateKey(date)) ?? null}
          inRamadan={isRamadan(chosenHijri)}
          isLoading={fasts == null}
          isFuture={dateKey(date) > dateKey(today)}
          onRecord={(kind) => recordFast(date, kind)}
        />
        <Pressable
          accessibilityRole="button"
          onPress={onShowWeek}
          style={styles.showWeek}
        >
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.showWeekText, { color: colors.primary }]}
          >
            See the week: {formatDateRange(week[0], week[6])}
          </Text>
        </Pressable>
      </View>
      <FastingLink fasts={fasts} />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  // Into the screen's margins, so that each day is easy to tap.
  calendar: {
    marginHorizontal: -16,
  },
  week: {
    flexDirection: "row",
  },
  weekday: {
    flex: 1,
    fontSize: 12,
    lineHeight: 28,
    textAlign: "center",
  },
  day: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 46,
  },
  number: {
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    lineHeight: 20,
  },
  bold: {
    fontWeight: "700",
  },
  hijri: {
    fontSize: 11,
    lineHeight: 16,
  },
  mark: {
    position: "absolute",
    right: 2,
    top: 3,
  },
  chosen: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  chosenDate: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
  chosenHijri: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  showWeek: {
    justifyContent: "center",
    minHeight: 48,
  },
  showWeekText: {
    fontSize: 16,
  },
});
