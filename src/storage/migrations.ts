import type { Db } from "./db";

/**
 * One change to the database's tables. Migrations are numbered from 1 with no
 * gaps, run in order, and are never edited once released: to change a table,
 * add a new migration. Each new migration needs a test that upgrades a
 * database at the version before it, with data in it, without losing that
 * data (see __tests__/storage-migrations-test.ts).
 */
export type Migration = {
  version: number;
  description: string;
  sql: string;
};

export const migrations: Migration[] = [
  {
    version: 1,
    description: "Settings, and the lines of the prayer someone knows",
    sql: `
      CREATE TABLE settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE TABLE known_lines (
        line_id TEXT PRIMARY KEY NOT NULL
      );
    `,
  },
  {
    version: 2,
    description: "Recorded fasts, one for each date at most",
    sql: `
      CREATE TABLE fasts (
        date TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL
      );
    `,
  },
];

/** The version the database is at: SQLite's `user_version`, 0 when new. */
export async function databaseVersion(db: Db): Promise<number> {
  const row = await db.first<{ user_version: number }>("PRAGMA user_version");
  return row?.user_version ?? 0;
}

/**
 * Brings the database up to the latest migration, and returns its version.
 *
 * Each migration runs in its own transaction together with the change to the
 * version number, so one that fails is undone completely: the data, the
 * tables and the version stay as they were before it, and the error is
 * passed on. Migrations before it stay done.
 */
export async function migrate(
  db: Db,
  list: Migration[] = migrations,
): Promise<number> {
  list.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error(
        `Migrations must be numbered 1, 2, 3 and so on; found ${migration.version} at position ${index + 1}.`,
      );
    }
  });

  const current = await databaseVersion(db);
  if (current > list.length) {
    // Made by a newer version of the app: don't touch it.
    throw new Error(
      `The saved data is from a newer version of Inabah (database version ${current}; this version knows up to ${list.length}).`,
    );
  }

  for (const migration of list.slice(current)) {
    await db.transaction(async (tx) => {
      await tx.exec(migration.sql);
      await tx.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
  return list.length;
}
