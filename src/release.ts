/**
 * Whether the app has Learn to Pray. A public release leaves it out until its
 * content is reviewed: `scripts/learn-to-pray.js` has the files and the rest
 * of how. Expo puts the variable's value in the app when it is built.
 */
export const hasLearnToPray =
  process.env.EXPO_PUBLIC_LEAVE_OUT_LEARN_TO_PRAY !== "1";

/** The screen the app opens on. */
export const firstScreen = hasLearnToPray ? "/" : "/prayer-times";
