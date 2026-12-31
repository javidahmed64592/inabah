import type { PrayerStep } from "@/content/schema";

type Rakah = PrayerStep["rakah"];

const ordinals = ["First", "Second", "Third", "Fourth"];

/** What a part of the prayer is called, such as "First rakah" or "Closing". */
export function rakahName(rakah: Rakah): string {
  if (rakah === "closing") return "Closing";
  const ordinal = ordinals[rakah - 1];
  return ordinal == null ? `Rakah ${rakah}` : `${ordinal} rakah`;
}

export type RakahPart = {
  rakah: Rakah;
  /** Where its first step is in the prayer, from 0. */
  start: number;
  steps: PrayerStep[];
};

/** A prayer's steps, split where the rakah changes. */
export function rakahParts(steps: PrayerStep[]): RakahPart[] {
  const parts: RakahPart[] = [];
  steps.forEach((step, index) => {
    const last = parts.at(-1);
    if (last?.rakah === step.rakah) last.steps.push(step);
    else parts.push({ rakah: step.rakah, start: index, steps: [step] });
  });
  return parts;
}
