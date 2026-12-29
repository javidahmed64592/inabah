import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import type { Position } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

import { figurePaths, poses, type FigurePaths } from "./prayer-figure-poses";
import { useReduceMotion } from "./use-reduce-motion";

/** How long the figure takes to move to a new position, in milliseconds. */
export const MOVE_DURATION = 800;

/** What a screen reader says for each position. */
export const positionLabels: Record<Position, string> = {
  "standing-hands-raised": "Figure standing with hands raised beside the head",
  "standing-hands-folded": "Figure standing with hands folded below the navel",
  standing: "Figure standing with arms at the sides",
  bowing: "Figure bowing with a level back and hands on the knees",
  prostrating:
    "Figure prostrating, with forehead, hands, knees and toes on the ground",
  sitting: "Figure sitting on the lower legs with hands on the thighs",
  "sitting-head-right": "Figure sitting with the head turned to the right",
  "sitting-head-left": "Figure sitting with the head turned to the left",
};

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * A figure with no facial features, on a prayer mat inside an arch, in the
 * given position. When the position changes, it moves there smoothly, or
 * straight away if the phone is set to reduce motion. Fills the width it has.
 */
export function PrayerFigure({ position }: { position: Position }) {
  const { scene } = useColors();
  const reduceMotion = useReduceMotion();
  const pose = useSharedValue(poses[position]);

  useEffect(() => {
    // Starts from wherever the figure is, even part way through a move.
    pose.set(
      reduceMotion
        ? poses[position]
        : withTiming(poses[position], {
            duration: MOVE_DURATION,
            easing: Easing.inOut(Easing.quad),
            // Decided above, from the setting as it is now.
            reduceMotion: ReduceMotion.Never,
          }),
    );
  }, [pose, position, reduceMotion]);

  const paths = useDerivedValue(() => figurePaths(pose.get()));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={positionLabels[position]}
      style={styles.frame}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 290">
        <Path d="M0 0H400V290H0Z" fill={scene.wall} />
        <Path
          d="M62 262V128C62 70 130 40 200 8C270 40 338 70 338 128V262Z"
          fill={scene.archEdge}
        />
        <Path
          d="M76 262V132C76 82 138 54 200 25C262 54 324 82 324 132V262Z"
          fill={scene.arch}
        />
        <Path
          d="M30 60l12 18-12 18-12-18ZM370 60l12 18-12 18-12-18ZM30 150l12 18-12 18-12-18ZM370 150l12 18-12 18-12-18Z"
          fill={scene.tile}
        />
        <Path d="M0 262H400V290H0Z" fill={scene.floor} />
        <Path d="M92 260H308L324 276H76Z" fill={scene.mat} />
        <Path
          d="M106 264H294L302 272H98Z"
          stroke={scene.matBorder}
          strokeWidth={1.5}
          fill="none"
        />

        <Limb paths={paths} part="foot" color={scene.skin} width={10} />
        <Limb paths={paths} part="neck" color={scene.skin} width={13} />
        <Limb paths={paths} part="shin" color={scene.clothes} width={28} />
        <Limb paths={paths} part="thigh" color={scene.clothes} width={30} />
        <Limb paths={paths} part="torso" color={scene.clothes} width={34} />
        <Shape paths={paths} part="head" color={scene.hair} />
        <Shape paths={paths} part="face" color={scene.skin} />
        <Shape paths={paths} part="cap" color={scene.cap} />
        <Limb paths={paths} part="arm" color={scene.sleeve} width={15} />
        <Limb paths={paths} part="hand" color={scene.skin} width={14} />
      </Svg>
    </View>
  );
}

type PartProps = {
  paths: SharedValue<FigurePaths>;
  part: keyof FigurePaths;
  color: string;
};

/** A part drawn as a thick line with round ends. */
function Limb({ paths, part, color, width }: PartProps & { width: number }) {
  const animatedProps = useAnimatedProps(() => ({ d: paths.get()[part] }));
  return (
    <AnimatedPath
      testID={`figure-${part}`}
      animatedProps={animatedProps}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

/** A part drawn as a filled shape. */
function Shape({ paths, part, color }: PartProps) {
  const animatedProps = useAnimatedProps(() => ({ d: paths.get()[part] }));
  return (
    <AnimatedPath
      testID={`figure-${part}`}
      animatedProps={animatedProps}
      fill={color}
    />
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 400 / 290,
    borderRadius: 10,
    overflow: "hidden",
    width: "100%",
  },
});
