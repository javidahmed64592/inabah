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
  /** A pale cobalt behind text, such as the days of Ramadan. */
  accentSurface: string;
  /** Red: the prayer mat. */
  mat: string;
  /** The Kaaba on the Qibla dial, and the gold band around it. */
  kaaba: string;
  kaabaBand: string;
  /** The prayer figure and the arch it stands in. */
  scene: SceneColors;
};

/** The colours of the drawing in `PrayerFigure`. */
export type SceneColors = {
  /** The tiled wall around the arch, and the floor. */
  wall: string;
  tile: string;
  floor: string;
  /** The arch's edge, and the space inside it, behind the figure. */
  archEdge: string;
  arch: string;
  mat: string;
  matBorder: string;
  /** The figure's clothes; the arm is darker, to show against the body. */
  clothes: string;
  sleeve: string;
  cap: string;
  hair: string;
  skin: string;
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
    accentSurface: "#E3EAFB",
    mat: "#A8322D",
    kaaba: "#1B1B1B",
    kaabaBand: "#D4A93A",
    scene: {
      wall: "#0F8B8D",
      tile: "#1B4B9B",
      floor: "#0A5F62",
      archEdge: "#FFFFFF",
      arch: "#D5EFEC",
      mat: "#C93A26",
      matBorder: "#FFFFFF",
      clothes: "#1B4B9B",
      sleeve: "#0E2D63",
      cap: "#FFFFFF",
      hair: "#2A1C15",
      skin: "#A8704D",
    },
  },
  dark: {
    background: "#0C1519",
    surface: "#142329",
    border: "#25373E",
    text: "#E6F0F1",
    textMuted: "#A2B4B9",
    primary: "#4CC9C0",
    accent: "#8FAEFF",
    accentSurface: "#1C2B4F",
    mat: "#F08A80",
    kaaba: "#1B1B1B",
    kaabaBand: "#D4A93A",
    scene: {
      wall: "#0B4F52",
      tile: "#173A75",
      floor: "#083B3E",
      archEdge: "#8FBDBB",
      arch: "#A9CFCC",
      mat: "#A8322D",
      matBorder: "#E3C9C4",
      clothes: "#1B4B9B",
      sleeve: "#0E2D63",
      cap: "#FFFFFF",
      hair: "#2A1C15",
      skin: "#A8704D",
    },
  },
};
