import { useColorScheme } from "react-native";

import { colors, type ColorScheme, type ThemeColors } from "./colors";

/** The colour scheme the system asks for; light if it doesn't say. */
export function useScheme(): ColorScheme {
  return useColorScheme() === "dark" ? "dark" : "light";
}

/** The colours for the system's current light or dark setting. */
export function useColors(): ThemeColors {
  return colors[useScheme()];
}
