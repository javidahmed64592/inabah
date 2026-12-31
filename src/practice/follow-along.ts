// The timing of the follow-along: which words come next, and how long each
// takes to say. Kept apart from the screen, so recorded audio can take the
// place of the clock (`Speaker`) without changing the screen.

import type { Line, PrayerStep } from "@/content/schema";

export const paces = ["slow", "steady"] as const;
export type Pace = (typeof paces)[number];

/** Milliseconds for each character of the transliteration. */
const PER_CHARACTER: Record<Pace, number> = { slow: 135, steady: 85 };
/** Even the shortest words get this long, in milliseconds. */
export const MIN_TIME = 2200;
/** Extra time at the start of a step, to move into its position. */
export const MOVING_TIME = 900;

/** Where the follow-along is: all counted from 0. */
export type Place = {
  step: number;
  line: number;
  /** Which time the line is being said, for one said several times. */
  repeat: number;
};

/** The place after this one, or null at the end of the prayer. */
export function nextPlace(steps: PrayerStep[], place: Place): Place | null {
  const { step, line, repeat } = place;
  const { lines } = steps[step];
  if (line < lines.length && repeat + 1 < (lines[line].repeat ?? 1)) {
    return { step, line, repeat: repeat + 1 };
  }
  if (line + 1 < lines.length) return { step, line: line + 1, repeat: 0 };
  if (step + 1 < steps.length) return { step: step + 1, line: 0, repeat: 0 };
  return null;
}

/** Words to be said once. */
export type Saying = {
  /** Null in a step with no words. */
  line: Line | null;
  /** Whether they are the first of a step, so there is a position to move to. */
  startsStep: boolean;
  pace: Pace;
};

/** How long to give some words, in milliseconds. */
export function sayingTime({ line, startsStep, pace }: Saying): number {
  const characters = line?.transliteration.text.length ?? 0;
  return (
    Math.max(MIN_TIME, characters * PER_CHARACTER[pace]) +
    (startsStep ? MOVING_TIME : 0)
  );
}

/**
 * Says some words, or waits while the person does, then calls `onDone`.
 * Returns a function that stops it, after which `onDone` is never called.
 */
export type Speaker = (saying: Saying, onDone: () => void) => () => void;

/** Waits for as long as the words should take. */
export const timedSpeaker: Speaker = (saying, onDone) => {
  const timer = setTimeout(onDone, sayingTime(saying));
  return () => clearTimeout(timer);
};
