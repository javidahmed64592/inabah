import { useCalendars } from "expo-localization";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { CalculationLink } from "@/components/calculation-link";
import { DatePicker } from "@/components/date-picker";
import { FastPicker } from "@/components/fast-picker";
import { FastWeek } from "@/components/fast-week";
import { FastingLink } from "@/components/fasting-link";
import { MosqueFinder } from "@/components/mosque-finder";
import { NotificationsLink } from "@/components/notifications-link";
import { PrayerTimesDay } from "@/components/prayer-times-day";
import { PrayerTimesMonth } from "@/components/prayer-times-month";
import { PrayerTimesTable } from "@/components/prayer-times-table";
import { useFasts } from "@/components/use-fasts";
import { useNow } from "@/components/use-now";
import {
  calculatePrayerTimes,
  dateInTimeZone,
  type CalendarDate,
  type Location,
} from "@/prayer-times/calculate";
import {
  addDays,
  addMonths,
  formatDate,
  formatDateRange,
  formatMonth,
  formatTime,
  formatTimeLeft,
  isSameDate,
  monthOf,
  weekOf,
} from "@/prayer-times/dates";
import {
  formatHijri,
  formatHijriMonths,
  isRamadan,
  toHijri,
  type HijriShift,
} from "@/prayer-times/hijri";
import { asrLabels, methodLabels, timeLabels } from "@/prayer-times/labels";
import { prayersNow } from "@/prayer-times/now";
import { timeNames, type PrayerTimeSettings } from "@/prayer-times/settings";
import { useColors } from "@/theme/use-colors";

type Props = {
  location: Location;
  settings: PrayerTimeSettings;
  hijriShift: HijriShift;
};

const views = ["day", "week", "month"] as const;
type ViewName = (typeof views)[number];

const viewLabels: Record<
  ViewName,
  { name: string; now: string; back: string }
> = {
  day: { name: "Day", now: "Today", back: "Back to today" },
  week: { name: "Week", now: "This week", back: "Back to this week" },
  month: { name: "Month", now: "This month", back: "Back to this month" },
};

/**
 * The next prayer, then the times of a day or a week, or a calendar of a month:
 * the one with today in it, until another is picked.
 */
export function PrayerTimesViews({ location, settings, hijriShift }: Props) {
  const colors = useColors();
  const calendar = useCalendars()[0];
  const uses24HourClock = calendar.uses24hourClock ?? true;
  // The phone counts from 1 for Sunday. Monday if it doesn't say.
  const firstDay = (calendar.firstWeekday ?? 2) - 1;
  const now = useNow();
  const { fasts, recordFast } = useFasts();
  const [view, setView] = useState<ViewName>("day");
  // Null follows today, so the screen moves on at midnight.
  const [picked, setPicked] = useState<CalendarDate | null>(null);

  const { today, current, next } = prayersNow(location, now, settings);
  const date = picked ?? today;

  const dates =
    view === "day"
      ? [date]
      : view === "week"
        ? weekOf(date, firstDay)
        : monthOf(date);
  const isNow = dates.some((shown) => isSameDate(shown, today));
  const show = (chosen: CalendarDate) =>
    setPicked(isSameDate(chosen, today) ? null : chosen);
  const move = (by: 1 | -1) =>
    show(
      view === "month"
        ? addMonths(date, by)
        : addDays(date, view === "week" ? by * 7 : by),
    );

  const first = toHijri(dates[0], hijriShift);
  const last = toHijri(dates[dates.length - 1], hijriShift);
  const hijri =
    first == null || last == null
      ? "No Hijri date"
      : view === "day"
        ? formatHijri(first)
        : formatHijriMonths(first, last);
  const hasRamadan = dates.some((shown) =>
    isRamadan(toHijri(shown, hijriShift)),
  );
  // The month shows the times of only the chosen date.
  const datesWithTimes = view === "month" ? [date] : dates;
  const note = [styles.note, { color: colors.textMuted }];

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
            {timeLabels[next.name]}{" "}
            {formatTime(next.time, location.timeZone, uses24HourClock)}
          </Text>
          <Text style={[styles.nextLabel, { color: colors.background }]}>
            {isSameDate(dateInTimeZone(next.time, location.timeZone), today)
              ? ""
              : "Tomorrow, "}
            in {formatTimeLeft(now, next.time)}
          </Text>
        </View>
      )}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Show"
        style={[
          styles.views,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {views.map((name) => {
          const checked = name === view;
          return (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => setView(name)}
              style={[
                styles.view,
                checked && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.viewName,
                  { color: checked ? colors.background : colors.text },
                ]}
              >
                {viewLabels[name].name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.dates}>
        <ArrowButton
          label={`Previous ${view}`}
          symbol="‹"
          onPress={() => move(-1)}
        />
        <View style={styles.date}>
          <DatePicker
            date={date}
            label={
              view === "day"
                ? formatDate(date)
                : view === "week"
                  ? formatDateRange(dates[0], dates[6])
                  : formatMonth(date)
            }
            onChange={show}
          />
        </View>
        <ArrowButton
          label={`Next ${view}`}
          symbol="›"
          onPress={() => move(1)}
        />
      </View>
      {/* One line, and always there, so nothing below it moves. */}
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          styles.hijri,
          hasRamadan
            ? { backgroundColor: colors.accentSurface, color: colors.accent }
            : { color: colors.textMuted },
        ]}
      >
        {hijri}
      </Text>
      {/* Always there, so nothing moves when other dates are shown. */}
      <View style={styles.now}>
        {isNow ? (
          <Text style={[styles.text, { color: colors.textMuted }]}>
            {viewLabels[view].now}
          </Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicked(null)}
            style={styles.nowButton}
          >
            <Text style={[styles.text, { color: colors.primary }]}>
              {viewLabels[view].back}
            </Text>
          </Pressable>
        )}
      </View>
      {view === "day" ? (
        <>
          <PrayerTimesDay
            location={location}
            settings={settings}
            date={date}
            current={current}
            next={next}
            uses24HourClock={uses24HourClock}
          />
          <View
            style={[
              styles.fast,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <FastPicker
              date={date}
              today={today}
              hijriShift={hijriShift}
              fasts={fasts}
              onRecord={recordFast}
            />
          </View>
        </>
      ) : view === "week" ? (
        <>
          <PrayerTimesTable
            location={location}
            settings={settings}
            hijriShift={hijriShift}
            dates={dates}
            today={today}
            uses24HourClock={uses24HourClock}
            onSelect={(chosen) => {
              show(chosen);
              setView("day");
            }}
          />
          <FastWeek
            dates={dates}
            date={date}
            today={today}
            hijriShift={hijriShift}
            fasts={fasts}
            onSelect={show}
            onRecord={recordFast}
          />
        </>
      ) : (
        <PrayerTimesMonth
          location={location}
          settings={settings}
          hijriShift={hijriShift}
          date={date}
          today={today}
          firstDay={firstDay}
          fasts={fasts}
          onRecordFast={recordFast}
          onSelect={show}
          onShowWeek={() => setView("week")}
        />
      )}
      <FastingLink fasts={fasts} />
      <MosqueFinder />
      <Text style={note}>
        Method: {methodLabels[settings.method].label}. Asr:{" "}
        {asrLabels[settings.asr].label}. Your mosque&apos;s times may differ.
      </Text>
      <Text style={note}>
        Hijri dates are the expected ones, from Saudi Arabia&apos;s Umm al-Qura
        calendar. Where you are, months may start a day or two earlier or later.
        Ramadan is shaded.
      </Text>
      <CalculationLink />
      <NotificationsLink />
      {datesWithTimes.some((shown) => {
        const times = calculatePrayerTimes(location, shown, settings);
        return timeNames.some((name) => times[name] == null);
      }) && (
        <Text style={note}>
          The sun doesn&apos;t rise or set as usual here on{" "}
          {view === "week" ? "some of these dates" : "this date"}, so some times
          can&apos;t be worked out. Ask a local mosque which times to use.
        </Text>
      )}
    </>
  );
}

type ArrowButtonProps = { label: string; symbol: string; onPress: () => void };

function ArrowButton({ label, symbol, onPress }: ArrowButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.arrow}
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
  views: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  view: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  // The same weight whether chosen or not, so the names don't move.
  viewName: {
    fontSize: 16,
    fontWeight: "600",
  },
  dates: {
    alignItems: "center",
    flexDirection: "row",
  },
  date: {
    alignItems: "center",
    flex: 1,
  },
  arrow: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    minWidth: 48,
  },
  symbol: {
    fontSize: 32,
    lineHeight: 36,
  },
  hijri: {
    alignSelf: "center",
    borderRadius: 8,
    fontSize: 16,
    lineHeight: 24,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  now: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  nowButton: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  fast: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
