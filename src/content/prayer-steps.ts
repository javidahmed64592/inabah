import type { PartUse, PrayerPart, PrayerStep } from "./schema";

/** A step's id in a prayer, such as `rakah-2-bow`, or `dua` in the closing. */
export function stepId(rakah: PartUse["rakah"], id: string): string {
  return rakah === "closing" ? id : `rakah-${rakah}-${id}`;
}

/** The steps of a prayer, from its parts. CI checks that every part exists. */
export function prayerSteps(
  uses: PartUse[],
  parts: PrayerPart[],
): PrayerStep[] {
  return uses.flatMap(({ part: id, rakah }) => {
    const part = parts.find((item) => item.id === id);
    if (part == null) throw new Error(`There is no part "${id}".`);
    return part.steps.map((step) => ({
      ...step,
      id: stepId(rakah, step.id),
      rakah,
    }));
  });
}
