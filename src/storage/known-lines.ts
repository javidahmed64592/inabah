import type { Db } from "./db";

// The lines of the prayer someone has ticked as known, by the line's id in
// the content files. Only the ids are kept: no dates and no history, since
// the app doesn't track progress over time.

/** The ids of every line ticked as known. */
export async function getKnownLines(db: Db): Promise<Set<string>> {
  const rows = await db.all<{ line_id: string }>(
    "SELECT line_id FROM known_lines",
  );
  return new Set(rows.map((row) => row.line_id));
}

/** Ticks a line as known, or takes the tick away. */
export async function setLineKnown(
  db: Db,
  lineId: string,
  known: boolean,
): Promise<void> {
  if (known) {
    await db.run(
      "INSERT INTO known_lines (line_id) VALUES (?) ON CONFLICT DO NOTHING",
      [lineId],
    );
  } else {
    await db.run("DELETE FROM known_lines WHERE line_id = ?", [lineId]);
  }
}
