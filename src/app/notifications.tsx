import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LocationLink } from "@/components/location-link";
import {
  askToNotify,
  askToNotifyOnTime,
  canNotify,
  canNotifyOnTime,
  DAYS_AHEAD,
} from "@/notifications/phone-notifications";
import { prayerNames, withPrayer } from "@/notifications/prayer-notifications";
import { timeLabels } from "@/prayer-times/labels";
import type { PrayerName } from "@/prayer-times/now";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

const LINE_HEIGHT = 24;

/** Chooses which prayers have a notification when their time begins. */
export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const { settings, changeSetting } = useSettings();
  const { location, prayerNotifications: chosen } = settings;
  const latest = useRef(chosen);
  // Null until the phone has said.
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [onTime, setOnTime] = useState<boolean | null>(null);
  const [refused, setRefused] = useState(false);

  // Both can be changed in the phone's settings while the app is open.
  useEffect(() => {
    let closed = false;
    const check = async () => {
      try {
        const answers = await Promise.all([canNotify(), canNotifyOnTime()]);
        if (closed) return;
        setAllowed(answers[0]);
        setOnTime(answers[1]);
        if (answers[0]) setRefused(false);
      } catch {
        // The screen says nothing about what it couldn't find out.
      }
    };
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      closed = true;
      subscription.remove();
    };
  }, []);

  async function turn(name: PrayerName, on: boolean) {
    const before = latest.current;
    try {
      if (on) {
        const granted = await askToNotify();
        setAllowed(granted);
        setRefused(!granted);
        if (!granted) return;
      }
      // Builds on the latest, so quick taps on different prayers all count.
      latest.current = withPrayer(latest.current, name, on);
      await changeSetting("prayerNotifications", latest.current);
    } catch {
      latest.current = before;
      Alert.alert(
        "Setting not saved",
        "Inabah couldn't save that setting. Please try again.",
      );
    }
  }

  const blocked = refused || (allowed === false && chosen.length > 0);
  const text = [styles.text, { color: colors.textMuted }];
  const note = [styles.note, { color: colors.textMuted }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      {/* A problem takes the place of the introduction, in room kept for the
          longer of them, so nothing below moves when there is one. */}
      <View style={{ minHeight: 3 * LINE_HEIGHT * fontScale }}>
        {blocked ? (
          <Text
            accessibilityRole="alert"
            style={[styles.text, { color: colors.mat }]}
          >
            Your phone doesn&apos;t let Inabah show notifications. Allow them in
            the phone&apos;s settings, below.
          </Text>
        ) : (
          <Text style={text}>
            {location == null
              ? "Prayer times depend on where you are, so choose a place first."
              : "Your phone can tell you when a prayer's time begins. Turn on the ones you want."}
          </Text>
        )}
      </View>
      {location == null && <LocationLink />}
      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {prayerNames.map((name, index) => {
          const on = chosen.includes(name);
          const disabled = location == null;
          return (
            <Pressable
              key={name}
              accessibilityRole="switch"
              accessibilityLabel={timeLabels[name]}
              accessibilityState={{ checked: on, disabled }}
              disabled={disabled}
              onPress={() => void turn(name, !on)}
              android_ripple={{ color: colors.border }}
              style={[
                styles.prayer,
                index > 0 && {
                  borderTopColor: colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Text
                style={[
                  styles.text,
                  { color: disabled ? colors.textMuted : colors.text },
                ]}
              >
                {timeLabels[name]}
              </Text>
              {/* Only shows the state: the whole row is what is tapped. */}
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
              >
                <Switch
                  disabled={disabled}
                  thumbColor={colors.surface}
                  trackColor={{ false: colors.textMuted, true: colors.primary }}
                  value={on}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={note}>
        They follow the location and times chosen in Inabah, so change the
        location when you travel. They work without a connection, for{" "}
        {DAYS_AHEAD} days after you last opened Inabah.
      </Text>
      <Text style={note}>
        The sound, and what shows on the lock screen, are in the phone&apos;s
        settings.
      </Text>
      <Button
        label="Open the phone's settings"
        onPress={() => void Linking.openSettings()}
      />
      {Platform.OS === "android" && (
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            Arriving on time
          </Text>
          <Button
            label={onTime ? "Exact times are allowed" : "Allow exact times"}
            disabled={onTime !== false}
            onPress={() => void askToNotifyOnTime().catch(() => {})}
          />
          {/* Last, so nothing moves when it changes. */}
          <Text style={note}>
            {onTime
              ? "Notifications should arrive when the prayer's time begins. Some phones still hold them back to save battery."
              : "Without this, Android can hold notifications back to save battery, so they may be late. It opens Android's setting for alarms and reminders; Inabah sets no alarms."}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

type ButtonProps = { label: string; disabled?: boolean; onPress: () => void };

function Button({ label, disabled = false, onPress }: ButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { borderColor: disabled ? colors.border : colors.primary },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: disabled ? colors.textMuted : colors.primary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
  section: {
    gap: 12,
    marginTop: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  text: {
    fontSize: 16,
    lineHeight: LINE_HEIGHT,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  group: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  prayer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  button: {
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
