import Svg, { Path, Rect } from "react-native-svg";

import { useColors } from "@/theme/use-colors";

/**
 * A phone on a figure of eight: the movement that recalibrates a compass.
 * Screen readers skip it, as the words beside it say the same.
 */
export function FigureOfEight() {
  const colors = useColors();
  return (
    <Svg
      testID="figure-of-eight"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      width={88}
      height={60}
      viewBox="0 0 88 60"
    >
      <Path
        d="M44 30C54 14 80 10 80 30S54 46 44 30 8 14 8 30 34 46 44 30Z"
        fill="none"
        stroke={colors.primary}
        strokeWidth={3}
      />
      <Rect
        x={16}
        y={4}
        width={16}
        height={28}
        rx={3}
        fill={colors.surface}
        stroke={colors.text}
        strokeWidth={2}
        transform="rotate(25 24 18)"
      />
    </Svg>
  );
}
