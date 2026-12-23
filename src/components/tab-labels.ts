// Android's tab bar cuts off a label that doesn't fit, and doesn't say when it
// has, so the tabs switch to short labels when the system font size would make
// the full ones too wide for a tab.

export const TAB_COUNT = 4;

// The width, in dp, the longest full label ("Learn to Pray") needs per unit of
// font scale. Measured on a phone 411dp wide (four tabs of about 103dp), where
// the full labels fit at font scale 1.3 and are cut off from 1.4.
const FULL_LABEL_WIDTH = 77;

export type TabLabels = {
  learnToPray: string;
  prayerTimes: string;
  qibla: string;
  settings: string;
};

const fullLabels: TabLabels = {
  learnToPray: "Learn to Pray",
  prayerTimes: "Prayer Times",
  qibla: "Qibla",
  settings: "Settings",
};

const shortLabels: TabLabels = {
  ...fullLabels,
  learnToPray: "Learn",
  prayerTimes: "Times",
};

/**
 * The tab labels for a screen `width` dp wide at the system's `fontScale`:
 * the full ones if they fit, otherwise the short ones.
 */
export function tabLabels(width: number, fontScale: number): TabLabels {
  const tabWidth = width / TAB_COUNT;
  return tabWidth >= FULL_LABEL_WIDTH * fontScale ? fullLabels : shortLabels;
}
