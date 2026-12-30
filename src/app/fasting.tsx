import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFasts } from "@/components/use-fasts";
import { countFasts } from "@/storage/fasts";
import { MAX_EARLIER_FASTS } from "@/storage/settings";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

/** How many fasts are left to make up, counting those from before the app. */
export default function FastingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, changeSetting } = useSettings();
  const { fasts } = useFasts();
  const [typed, setTyped] = useState(
    settings.earlierFasts === 0 ? "" : String(settings.earlierFasts),
  );
  const counts = fasts && countFasts(fasts, settings.earlierFasts);

  async function changeEarlier(text: string) {
    const digits = text.replace(/\D/g, "");
    setTyped(digits);
    try {
      await changeSetting("earlierFasts", Number(digits));
    } catch {
      Alert.alert(
        "Number not saved",
        "Inabah couldn't save that number. Please try again.",
      );
    }
  }

  const text = [styles.text, { color: colors.text }];
  const note = [styles.note, { color: colors.textMuted }];
  const line = {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View accessible style={styles.row}>
          <Text style={[text, styles.label, styles.bold]}>Left to make up</Text>
          <Text style={[styles.left, { color: colors.primary }]}>
            {counts?.left}
          </Text>
        </View>
        <View style={[styles.row, line]}>
          <Text style={[text, styles.label]}>From before you used Inabah</Text>
          <TextInput
            accessibilityLabel="Fasts to make up from before you used Inabah"
            keyboardType="number-pad"
            maxLength={String(MAX_EARLIER_FASTS).length}
            onChangeText={changeEarlier}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            selectTextOnFocus
            style={[
              styles.input,
              { borderColor: colors.textMuted, color: colors.text },
            ]}
            value={typed}
          />
        </View>
        <View accessible style={[styles.row, line]}>
          <Text style={[text, styles.label]}>Days marked To make up</Text>
          <Text style={[text, styles.number]}>{counts?.toMakeUp}</Text>
        </View>
        <View accessible style={[styles.row, line]}>
          <Text style={[text, styles.label]}>Days marked Make-up fast</Text>
          <Text style={[text, styles.number]}>{counts?.madeUp}</Text>
        </View>
      </View>
      <Text style={note}>
        Mark days in Prayer Times, in the Day, Week or Month view. A day in
        Ramadan can be marked To make up. When you make a fast up, mark the day
        you did it as Make-up fast, and the number left goes down by one.
      </Text>
      <Text style={note}>
        This stays on your phone, and you never need to give a reason. If you
        aren&apos;t sure which fasts to make up, ask a local scholar.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  label: {
    flex: 1,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  bold: {
    fontWeight: "600",
  },
  left: {
    fontSize: 28,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  number: {
    fontVariant: ["tabular-nums"],
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    minHeight: 48,
    paddingHorizontal: 12,
    textAlign: "right",
    width: 80,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
