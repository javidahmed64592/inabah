import {
  StyleSheet,
  Text,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
} from "react-native";

import { arabicFontFamily } from "@/theme/fonts";
import { useColors } from "@/theme/use-colors";

type Props = {
  /** Arabic text, exactly as it is in its source. */
  children: string;
  /** The text size before the system's font size setting is applied. */
  size?: number;
  style?: StyleProp<TextStyle>;
};

// Amiri Quran's marks sit well above and below the letters, so lines need
// about twice the font size to keep them from touching or being cut off.
const LINE_HEIGHT = 2.1;
// Android draws nothing outside a text's box, and its first and last lines
// get less room than the rest, so marks there need padding. Padding doesn't
// grow with the system font size the way text does, so it is scaled by hand.
const EDGE_PADDING = 0.5;

/**
 * Arabic text: right to left, in Amiri Quran, with room for every mark. Use it
 * for all Arabic, so screen readers read it as Arabic and nothing is clipped.
 * It grows with the system font size and wraps instead of being cut off.
 */
export function ArabicText({ children, size = 26, style }: Props) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <Text
      accessibilityLanguage="ar"
      style={[
        styles.text,
        {
          color: colors.text,
          fontSize: size,
          lineHeight: size * LINE_HEIGHT,
          paddingVertical: size * fontScale * EDGE_PADDING,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: arabicFontFamily,
    textAlign: "right",
    writingDirection: "rtl",
  },
});
