import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Line, Path, Rect, Text } from "react-native-svg";

import { nextDialAngle } from "@/qibla/direction";
import { useColors } from "@/theme/use-colors";

import { useReduceMotion } from "./use-reduce-motion";

/** How long the dial takes to follow a new reading, in milliseconds. */
export const TURN_DURATION = 200;

const VIEW_BOX = "-150 -150 300 300";
const TICKS = Array.from({ length: 24 }, (_, index) => index * 15);
const LETTERS = [
  ["N", 0],
  ["E", 90],
  ["S", 180],
  ["W", 270],
] as const;

type Props = {
  /** The Qibla's direction, in degrees from north. */
  bearing: number;
  /** Where the phone points, or null to keep north at the top. */
  heading: number | null;
  /** Whether to show that the phone is facing the Qibla. */
  facing: boolean;
};

/**
 * A compass dial with the Kaaba marked on it. It turns as the phone does, so
 * the Kaaba is under the pointer at the top when the phone faces the Qibla.
 * With no heading, it stays still with north at the top, and no pointer.
 */
export function QiblaDial({ bearing, heading, facing }: Props) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const target = useRef(0);
  const angle = useSharedValue(0);

  useEffect(() => {
    target.current = nextDialAngle(target.current, heading ?? 0);
    angle.set(
      reduceMotion
        ? target.current
        : withTiming(target.current, {
            duration: TURN_DURATION,
            easing: Easing.out(Easing.quad),
            // Decided above, from the setting as it is now.
            reduceMotion: ReduceMotion.Never,
          }),
    );
  }, [angle, heading, reduceMotion]);

  const turned = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.get()}deg` }],
  }));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Compass dial with the Qibla marked at ${Math.round(bearing) % 360}° from north`}
      style={styles.frame}
    >
      <Animated.View testID="qibla-dial" style={[styles.layer, turned]}>
        <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
          <Circle
            r={120}
            fill={colors.surface}
            stroke={facing ? colors.primary : colors.border}
            strokeWidth={facing ? 8 : 4}
          />
          {TICKS.map((tick) => (
            <Line
              key={tick}
              y1={-112}
              y2={tick % 90 === 0 ? -100 : -106}
              stroke={colors.textMuted}
              strokeWidth={tick % 90 === 0 ? 3 : 1.5}
              transform={`rotate(${tick})`}
            />
          ))}
          {LETTERS.map(([letter, at]) => (
            <Text
              key={letter}
              y={-78}
              fill={letter === "N" ? colors.mat : colors.textMuted}
              fontSize={20}
              fontWeight="600"
              textAnchor="middle"
              transform={`rotate(${at})`}
            >
              {letter}
            </Text>
          ))}
          <G transform={`rotate(${bearing})`}>
            <Line
              y1={0}
              y2={-100}
              stroke={colors.primary}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <Rect
              x={-16}
              y={-136}
              width={32}
              height={32}
              rx={3}
              fill={colors.kaaba}
              stroke={colors.kaabaBand}
              strokeWidth={2}
            />
            <Rect
              x={-16}
              y={-127}
              width={32}
              height={5}
              fill={colors.kaabaBand}
            />
          </G>
          <Circle r={7} fill={colors.primary} />
        </Svg>
      </Animated.View>
      {heading != null && (
        <View testID="phone-pointer" style={styles.layer}>
          <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
            <Path d="M-9 -150H9L0 -139Z" fill={colors.text} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: "center",
    aspectRatio: 1,
    maxWidth: 320,
    width: "100%",
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
});
