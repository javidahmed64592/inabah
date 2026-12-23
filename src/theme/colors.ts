// The app's colours for light and dark mode, which follow the system setting.
// Turquoise is the main colour, cobalt the accent, and red the prayer mat.
// Every text colour has a contrast of at least 4.5:1 (WCAG AA) on both the
// background and the surface colour.

export type ColorScheme = "light" | "dark";

export type ThemeColors = {
  /** The screen behind everything. */
  background: string;
  /** Cards and the tab bar, drawn on the background. */
  surface: string;
  /** Lines between parts of a screen. */
  border: string;
  /** Body text and headings. */
  text: string;
  /** Secondary text. */
  textMuted: string;
  /** Turquoise: the selected tab, buttons and links. */
  primary: string;
  /** Cobalt: highlights that need to stand apart from the primary colour. */
  accent: string;
  /** Red: the prayer mat. */
  mat: string;
};

export const colors: Record<ColorScheme, ThemeColors> = {
  light: {
    background: "#F5F9F9",
    surface: "#FFFFFF",
    border: "#D3E0E2",
    text: "#132228",
    textMuted: "#4B5E66",
    primary: "#0A7373",
    accent: "#1E4DB7",
    mat: "#A8322D",
  },
  dark: {
    background: "#0C1519",
    surface: "#142329",
    border: "#25373E",
    text: "#E6F0F1",
    textMuted: "#A2B4B9",
    primary: "#4CC9C0",
    accent: "#8FAEFF",
    mat: "#F08A80",
  },
};
