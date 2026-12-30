import {
  databaseVersion,
  migrate,
  migrations,
  type Migration,
} from "@/storage/migrations";
import { makeTempDir, openNodeDb, type NodeDb } from "../test-utils/node-db";

const latest = migrations.length;

async function tableNames(db: NodeDb): Promise<string[]> {
  const rows = await db.all<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
  );
  return rows.map((row) => row.name);
}

async function columnNames(db: NodeDb, table: string): Promise<string[]> {
  const rows = await db.all<{ name: string }>(
    `SELECT name FROM pragma_table_info('${table}')`,
  );
  return rows.map((row) => row.name);
}

// A database at version 1, with a setting and two known lines in it.
async function versionOneWithData(db: NodeDb): Promise<void> {
  await migrate(db, migrations.slice(0, 1));
  await db.run("INSERT INTO settings (key, value) VALUES (?, ?)", [
    "theme",
    '"dark"',
  ]);
  await db.run("INSERT INTO known_lines (line_id) VALUES (?), (?)", [
    "fatihah-1",
    "fatihah-2",
  ]);
}

async function savedData(db: NodeDb) {
  return {
    settings: await db.all("SELECT key, value FROM settings ORDER BY key"),
    knownLines: await db.all(
      "SELECT line_id FROM known_lines ORDER BY line_id",
    ),
  };
}

describe("migrate", () => {
  test("creates the tables in a new database", async () => {
    const db = openNodeDb();

    await expect(migrate(db)).resolves.toBe(latest);

    expect(await databaseVersion(db)).toBe(latest);
    expect(await tableNames(db)).toEqual(["fasts", "known_lines", "settings"]);
  });

  test("changes nothing when the database is up to date", async () => {
    const db = openNodeDb();
    await versionOneWithData(db);
    await migrate(db);
    const before = await savedData(db);

    await migrate(db);

    expect(await databaseVersion(db)).toBe(latest);
    expect(await savedData(db)).toEqual(before);
  });

  test.each(Array.from({ length: latest }, (_, version) => version))(
    "upgrades a database at version %i to the latest",
    async (version) => {
      const db = openNodeDb();
      await migrate(db, migrations.slice(0, version));

      await migrate(db);

      expect(await databaseVersion(db)).toBe(latest);
    },
  );

  test("adds fasts to a version 1 database without losing its data", async () => {
    const db = openNodeDb();
    await versionOneWithData(db);
    const before = await savedData(db);

    await expect(migrate(db, migrations.slice(0, 2))).resolves.toBe(2);

    expect(await savedData(db)).toEqual(before);
    expect(await columnNames(db, "fasts")).toEqual(["date", "kind"]);
    expect(await db.all("SELECT * FROM fasts")).toEqual([]);
  });

  test("upgrades an old database without losing its data", async () => {
    const dir = makeTempDir();
    try {
      const old = openNodeDb(dir.path("inabah.db"));
      await versionOneWithData(old);
      const before = await savedData(old);
      old.close();

      // A later version of the app adds a table and a column.
      const withVersionTwo: Migration[] = [
        ...migrations.slice(0, 1),
        {
          version: 2,
          description: "Saved verses, and a note on each known line",
          sql: `
            CREATE TABLE saved_verses (verse_id TEXT PRIMARY KEY NOT NULL);
            ALTER TABLE known_lines ADD COLUMN note TEXT;
          `,
        },
      ];
      const reopened = openNodeDb(dir.path("inabah.db"));
      await expect(migrate(reopened, withVersionTwo)).resolves.toBe(2);

      expect(await tableNames(reopened)).toEqual([
        "known_lines",
        "saved_verses",
        "settings",
      ]);
      expect(await savedData(reopened)).toEqual(before);
      reopened.close();
    } finally {
      dir.remove();
    }
  });

  test("leaves the old data, tables and version as they were when a migration fails", async () => {
    const db = openNodeDb();
    await versionOneWithData(db);
    const before = await savedData(db);

    // Changes a table and deletes data, then fails part-way.
    const failing: Migration[] = [
      ...migrations.slice(0, 1),
      {
        version: 2,
        description: "Fails part-way",
        sql: `
          ALTER TABLE settings ADD COLUMN changed_at TEXT;
          DELETE FROM known_lines;
          INSERT INTO table_that_does_not_exist VALUES (1);
        `,
      },
    ];

    await expect(migrate(db, failing)).rejects.toThrow(/no such table/);

    expect(await databaseVersion(db)).toBe(1);
    expect(await columnNames(db, "settings")).toEqual(["key", "value"]);
    expect(await savedData(db)).toEqual(before);
  });

  test("keeps the migrations before one that fails", async () => {
    const db = openNodeDb();

    const failing: Migration[] = [
      ...migrations.slice(0, 1),
      { version: 2, description: "Fails", sql: "NOT SQL" },
    ];

    await expect(migrate(db, failing)).rejects.toThrow();
    expect(await databaseVersion(db)).toBe(1);
    expect(await tableNames(db)).toEqual(["known_lines", "settings"]);
  });

  test("refuses a database from a newer version of the app", async () => {
    const db = openNodeDb();
    await versionOneWithData(db);
    await db.exec("PRAGMA user_version = 99");
    const before = await savedData(db);

    await expect(migrate(db)).rejects.toThrow(/newer version of Inabah/);

    expect(await databaseVersion(db)).toBe(99);
    expect(await savedData(db)).toEqual(before);
  });

  test("refuses migrations that aren't numbered 1, 2, 3 and so on", async () => {
    const db = openNodeDb();
    const gap: Migration[] = [
      ...migrations.slice(0, 1),
      { version: 3, description: "Skips 2", sql: "" },
    ];

    await expect(migrate(db, gap)).rejects.toThrow(/numbered/);
    expect(await databaseVersion(db)).toBe(0);
  });
});
