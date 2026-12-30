import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Rect } from "react-native-svg";

import { useColors } from "@/theme/use-colors";

const TEETH = [0, 45, 90, 135, 180, 225, 270, 315];

/** The top of every tab: its title, and a gear that opens Settings. */
export function AppHeader({ title }: { title: string }) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.header,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {title}
      </Text>
      <Link href="/settings" asChild>
        <Pressable
          accessibilityLabel="Settings"
          android_ripple={{ color: colors.border, borderless: true }}
          style={styles.button}
        >
          <Gear color={colors.textMuted} />
        </Pressable>
      </Link>
    </View>
  );
}

// Drawn rather than taken from an icon font, which would load after the header
// and make the gear appear late.
function Gear({ color }: { color: string }) {
  return (
    <Svg width={26} height={26} viewBox="-12 -12 24 24">
      <G fill={color}>
        {TEETH.map((angle) => (
          <Rect
            key={angle}
            x={-2}
            y={-10.5}
            width={4}
            height={5}
            rx={1}
            transform={`rotate(${angle})`}
          />
        ))}
      </G>
      <Circle r={5.75} fill="none" stroke={color} strokeWidth={3.5} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    minHeight: 64,
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: "600",
  },
  button: {
    alignItems: "center",
    height: 48,
    justifyContent: "center",
    width: 48,
  },
});
