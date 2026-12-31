export const helpLevels = ["all", "known", "first", "none"] as const;
/**
 * How much of the words the practice screen shows: everything, everything but
 * the lines ticked as known, the first word of each line, or none of them.
 */
export type HelpLevel = (typeof helpLevels)[number];

/** How much of one line to show. */
export type WordsShown = "all" | "first" | "none";

export function wordsShown(level: HelpLevel, isKnown: boolean): WordsShown {
  if (level === "known") return isKnown ? "none" : "all";
  return level;
}

/** The first word, with dots after it if there are more. */
export function firstWord(text: string): string {
  const [first, ...others] = text.trim().split(/\s+/);
  return others.length > 0 ? `${first} …` : first;
}
