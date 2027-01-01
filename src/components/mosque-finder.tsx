import { useState } from "react";
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { mosqueSearchUrl } from "@/components/mosque-search";
import { useColors } from "@/theme/use-colors";

const NOTE_LINE_HEIGHT = 20;

/** A button that searches for mosques nearby in the phone's maps app. */
export function MosqueFinder() {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const [failed, setFailed] = useState(false);

  async function open() {
    try {
      await Linking.openURL(mosqueSearchUrl(Platform.OS));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <View style={styles.content}>
      <Pressable
        accessibilityRole="button"
        onPress={() => void open()}
        style={[styles.button, { borderColor: colors.primary }]}
      >
        <Text style={[styles.buttonText, { color: colors.primary }]}>
          Find a mosque nearby
        </Text>
      </Pressable>
      {/* The problem takes the place of the note, in room kept for the longer
          of the two, so nothing below moves. */}
      <View style={{ minHeight: 3 * NOTE_LINE_HEIGHT * fontScale }}>
        {failed ? (
          <Text
            accessibilityRole="alert"
            style={[styles.note, { color: colors.mat }]}
          >
            No maps app could be opened. Install one, such as{" "}
            {Platform.OS === "android" ? "Google Maps" : "Apple Maps"}, or turn
            it back on in your phone&apos;s settings, then try again.
          </Text>
        ) : (
          <Text style={[styles.note, { color: colors.textMuted }]}>
            Opens your maps app, which searches near you and needs a connection.
            Inabah doesn&apos;t send it your location.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 8,
  },
  button: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonText: {
    fontSize: 16,
    lineHeight: 24,
  },
  note: {
    fontSize: 14,
    lineHeight: NOTE_LINE_HEIGHT,
  },
});
