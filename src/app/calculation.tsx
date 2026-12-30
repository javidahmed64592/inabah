import { useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceList } from "@/components/choice-list";
import { MinutesStepper } from "@/components/minutes-stepper";
import { TimesPreview } from "@/components/times-preview";
import { useNow } from "@/components/use-now";
import { dateInTimeZone } from "@/prayer-times/calculate";
import { formatDate } from "@/prayer-times/dates";
import {
  hijriShifts,
  ramadanStart,
  type HijriShift,
} from "@/prayer-times/hijri";
import {
  asrLabels,
  highLatitudeLabels,
  methodLabels,
  timeLabels,
} from "@/prayer-times/labels";
import {
  defaultSavedPrayerTimeSettings,
  isDefault,
  MAX_ADJUSTMENT,
  resolvePrayerTimeSettings,
  suggestedMethod,
  withAdjustment,
  type SavedPrayerTimeSettings,
} from "@/prayer-times/saved-settings";
import {
  asrOptions,
  calculationMethods,
  highLatitudeRules,
  timeNames,
} from "@/prayer-times/settings";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

const shiftLabels: Record<HijriShift, string> = {
  [-2]: "2 days earlier",
  [-1]: "1 day earlier",
  0: "As calculated",
  1: "1 day later",
  2: "2 days later",
};

function sayNotSaved() {
  Alert.alert(
    "Setting not saved",
    "Inabah couldn't save that setting. Please try again.",
  );
}

/** Chooses how prayer times and Hijri dates are worked out, with today's times to compare. */
export default function CalculationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, changeSetting } = useSettings();
  const { location } = settings;
  const countryCode = location?.countryCode ?? null;

  // What is on the screen changes at once, and is saved after. Each change
  // builds on the latest, so quick taps on + and − all count.
  const [chosen, setChosen] = useState(settings.prayerTimes);
  const latest = useRef(chosen);

  async function change(
    update: (current: SavedPrayerTimeSettings) => SavedPrayerTimeSettings,
  ) {
    const before = latest.current;
    const after = update(before);
    latest.current = after;
    setChosen(after);
    try {
      await changeSetting("prayerTimes", after);
    } catch {
      if (latest.current === after) {
        latest.current = before;
        setChosen(before);
      }
      sayNotSaved();
    }
  }

  async function changeHijriShift(value: string) {
    const shift = hijriShifts.find((known) => String(known) === value);
    if (shift == null) return;
    try {
      await changeSetting("hijriShift", shift);
    } catch {
      sayNotSaved();
    }
  }

  // The phone's date will do until a location is chosen.
  const timeZone =
    location?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const today = dateInTimeZone(useNow(), timeZone);

  const muted = { color: colors.textMuted };
  const card = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  };
  const unchanged = isDefault(chosen);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.preview, card]}>
        {location == null ? (
          <Text style={[styles.note, muted]}>
            Choose a location to see today&apos;s times change here.
          </Text>
        ) : (
          <TimesPreview
            location={location}
            settings={resolvePrayerTimeSettings(chosen, countryCode)}
          />
        )}
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 20 },
        ]}
      >
        <Text style={[styles.note, muted]}>
          Fajr and Isha depend on how far the sun is below the horizon, and
          authorities use different angles. Some timetables also add a few
          minutes. To match your mosque&apos;s, pick its method, then adjust the
          minutes. Today&apos;s times, above, change as you do.
        </Text>
        <ChoiceList
          title="Method"
          choices={[
            {
              value: "suggested",
              label: "Suggested for this location",
              detail: methodLabels[suggestedMethod(countryCode)].label,
            },
            ...calculationMethods.map((value) => ({
              value,
              ...methodLabels[value],
            })),
          ]}
          selected={chosen.method}
          onSelect={(method) => change((now) => ({ ...now, method }))}
        />
        <ChoiceList
          title="Asr"
          choices={asrOptions.map((value) => ({ value, ...asrLabels[value] }))}
          selected={chosen.asr}
          onSelect={(asr) => change((now) => ({ ...now, asr }))}
        />
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            Adjust the minutes
          </Text>
          <View style={[styles.group, card]}>
            {timeNames.map((name) => (
              <MinutesStepper
                key={name}
                label={timeLabels[name]}
                minutes={chosen.adjustments[name] ?? 0}
                max={MAX_ADJUSTMENT}
                onChange={(minutes) => {
                  const by = minutes - (chosen.adjustments[name] ?? 0);
                  change((now) =>
                    withAdjustment(
                      now,
                      name,
                      (now.adjustments[name] ?? 0) + by,
                    ),
                  );
                }}
              />
            ))}
          </View>
        </View>
        <ChoiceList
          title="Short summer nights"
          choices={highLatitudeRules.map((value) => ({
            value,
            ...highLatitudeLabels[value],
          }))}
          selected={chosen.highLatitudeRule}
          onSelect={(highLatitudeRule) =>
            change((now) => ({ ...now, highLatitudeRule }))
          }
          note="Far from the equator, twilight can last all night in summer. This limits how early Fajr and how late Isha can be. The Moonsighting Committee method has its own limit, so this doesn't change it."
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: unchanged }}
          disabled={unchanged}
          onPress={() => change(() => defaultSavedPrayerTimeSettings)}
          style={[
            styles.reset,
            { borderColor: unchanged ? colors.border : colors.primary },
          ]}
        >
          <Text
            style={[
              styles.resetText,
              { color: unchanged ? colors.textMuted : colors.primary },
            ]}
          >
            Go back to the suggested settings
          </Text>
        </Pressable>
        <ChoiceList
          title="Hijri dates"
          choices={hijriShifts.map((shift) => {
            const start = ramadanStart(today, shift);
            return {
              value: String(shift),
              label: shiftLabels[shift],
              detail:
                start == null ? undefined : `Ramadan from ${formatDate(start)}`,
            };
          })}
          selected={String(settings.hijriShift)}
          onSelect={changeHijriShift}
          note="These are calculated with Saudi Arabia's Umm al-Qura calendar. Many places wait to see the new moon, so follow your mosque and move the dates to match."
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  preview: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  content: {
    gap: 20,
    padding: 20,
  },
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
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  reset: {
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
  },
  resetText: {
    fontSize: 16,
  },
});
