import type { CalendarDate } from "@/prayer-times/calculate";

import type { Db } from "./db";

// The fasts someone has recorded, one for each date at most. They are kept by
// their Gregorian date, and what each one is was chosen by the person, so
// moving Hijri dates never changes a record or a count.

/**
 * What a day was: a fast, a fast still to be made up, or a fast that made one
 * up. A day with nothing recorded says nothing about it.
 */
export const fastKinds = ["fasted", "toMakeUp", "madeUp"] as const;
export type FastKind = (typeof fastKinds)[number];

/** The recorded fasts, by `dateKey`. */
export type Fasts = ReadonlyMap<string, FastKind>;

/** A date as text, such as "2027-02-08". */
export function dateKey({ year, month, day }: CalendarDate): string {
  const pad = (value: number, length: number) =>
    String(value).padStart(length, "0");
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** Every recorded fast. Kinds this version doesn't know are left out. */
export async function getFasts(db: Db): Promise<Fasts> {
  const rows = await db.all<{ date: string; kind: string }>(
    "SELECT date, kind FROM fasts",
  );
  const fasts = new Map<string, FastKind>();
  for (const { date, kind } of rows) {
    const known = fastKinds.find((name) => name === kind);
    if (known != null) fasts.set(date, known);
  }
  return fasts;
}

/** Records a day's fast in place of what was there, or clears it if null. */
export async function setFast(
  db: Db,
  date: CalendarDate,
  kind: FastKind | null,
): Promise<void> {
  if (kind == null) {
    await db.run("DELETE FROM fasts WHERE date = ?", [dateKey(date)]);
  } else {
    await db.run(
      "INSERT INTO fasts (date, kind) VALUES (?, ?) ON CONFLICT (date) DO UPDATE SET kind = excluded.kind",
      [dateKey(date), kind],
    );
  }
}

/** How many fasts are left to make up, and what that comes from. */
export function countFasts(fasts: Fasts, earlier: number) {
  const kinds = [...fasts.values()];
  const toMakeUp = kinds.filter((kind) => kind === "toMakeUp").length;
  const madeUp = kinds.filter((kind) => kind === "madeUp").length;
  return { toMakeUp, madeUp, left: Math.max(0, earlier + toMakeUp - madeUp) };
}
