import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import type { SavedLocation } from "@/location/saved-location";
import {
  describeTurn,
  isFacing,
  qiblaBearing,
  shortestTurn,
} from "@/qibla/direction";
import { useCompass, type Compass } from "@/qibla/use-compass";
import { useColors } from "@/theme/use-colors";

import { QiblaDial } from "./qibla-dial";

const FACING = "Facing the Qibla";

/** What to say under the dial about the compass. */
function compassNote(compass: Compass): string {
  switch (compass.status) {
    case "starting":
    case "reading":
      return "Hold your phone flat, away from metal and magnets. A phone's compass can be several degrees out.";
    case "not-allowed":
      return "To turn the dial as you move, the compass needs your approximate location, which it uses to find true north. It stays on your phone.";
    case "no-true-north":
      return "The compass can't find true north, because your phone doesn't know where it is. Check that location is turned on.";
    case "no-reading":
      return "There is no reading from a compass. Try turning your phone. If nothing changes, it may not have one.";
    case "unsupported":
      return "The compass needs Android 12 or later in this app.";
  }
}

/** The direction of the Qibla from a place, on a dial that follows the phone. */
export function QiblaCompass({ location }: { location: SavedLocation }) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  // Every tab's screen stays open, so the compass follows the one showing.
  const { compass, allow } = useCompass(useIsFocused());
  const bearing = qiblaBearing(location);
  const heading = compass.status === "reading" ? compass.heading : null;
  const turn = heading == null ? null : shortestTurn(heading, bearing);

  const [wasFacing, setFacing] = useState(false);
  const facing = turn != null && isFacing(turn, wasFacing);
  if (facing !== wasFacing) setFacing(facing);

  // Said once on arriving: reading out every change of angle would never stop.
  useEffect(() => {
    if (facing) AccessibilityInfo.announceForAccessibility(FACING);
  }, [facing]);

  const fromNorth = `From north, turn ${describeTurn(shortestTurn(0, bearing))}`;
  let direction: string;
  if (compass.status === "starting") direction = "Starting the compass…";
  else if (turn == null) direction = fromNorth;
  else direction = facing ? FACING : `Turn ${describeTurn(turn)}`;

  return (
    <View style={styles.content}>
      {/* Room for two lines, so the dial stays put whatever this says. */}
      <View style={[styles.direction, { minHeight: 2 * 30 * fontScale }]}>
        <Text
          style={[
            styles.directionText,
            { color: facing ? colors.primary : colors.text },
          ]}
        >
          {direction}
        </Text>
      </View>
      <QiblaDial bearing={bearing} heading={heading} facing={facing} />
      <Text style={[styles.bearing, { color: colors.text }]}>
        {`The Qibla is ${Math.round(bearing) % 360}° clockwise from north`}
      </Text>
      <Text style={[styles.note, { color: colors.textMuted }]}>
        {compassNote(compass)}
      </Text>
      {compass.status === "not-allowed" && (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            void (compass.canAskAgain ? allow() : Linking.openSettings())
          }
          style={[styles.button, { borderColor: colors.primary }]}
        >
          <Text style={[styles.buttonText, { color: colors.primary }]}>
            {compass.canAskAgain ? "Use the compass" : "Open settings"}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  direction: {
    justifyContent: "center",
  },
  directionText: {
    fontSize: 24,
    fontWeight: "600",
    lineHeight: 30,
    textAlign: "center",
  },
  bearing: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  note: {
    fontSize: 16,
    lineHeight: 24,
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
});
