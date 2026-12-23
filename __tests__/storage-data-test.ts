import { getKnownLines, setLineKnown } from "@/storage/known-lines";
import { migrate } from "@/storage/migrations";
import { defaultSettings, getSettings, setSetting } from "@/storage/settings";

import { makeTempDir, openNodeDb } from "../test-utils/node-db";

async function newDb() {
  const db = openNodeDb();
  await migrate(db);
  return db;
}

describe("settings", () => {
  test("are their defaults until saved", async () => {
    const db = await newDb();

    expect(await getSettings(db)).toEqual(defaultSettings);
    expect(defaultSettings).toEqual({ school: "hanafi", theme: "system" });
  });

  test("keep what is saved", async () => {
    const db = await newDb();

    await setSetting(db, "theme", "dark");
    await setSetting(db, "theme", "light");

    expect(await getSettings(db)).toEqual({ school: "hanafi", theme: "light" });
  });

  test("ignore values and keys this version doesn't know", async () => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?), (?, ?)", [
      "theme",
      '"sepia"',
      "font",
      '"large"',
    ]);

    expect(await getSettings(db)).toEqual(defaultSettings);
  });

  test("ignore a value that isn't valid JSON", async () => {
    const db = await newDb();
    await db.run("INSERT INTO settings (key, value) VALUES (?, ?)", [
      "theme",
      "dark",
    ]);

    expect((await getSettings(db)).theme).toBe("system");
  });

  test("refuse to save a value the setting can't take", async () => {
    const db = await newDb();

    await expect(
      // @ts-expect-error: not a value of the theme setting
      setSetting(db, "theme", "sepia"),
    ).rejects.toThrow(/isn't a value of the theme setting/);
    expect((await getSettings(db)).theme).toBe("system");
  });
});

describe("known lines", () => {
  test("can be ticked and unticked", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", true);
    await setLineKnown(db, "fatihah-2", true);
    await setLineKnown(db, "fatihah-1", false);

    expect(await getKnownLines(db)).toEqual(new Set(["fatihah-2"]));
  });

  test("ticking a line twice keeps it once", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", true);
    await setLineKnown(db, "fatihah-1", true);

    expect(await getKnownLines(db)).toEqual(new Set(["fatihah-1"]));
  });

  test("unticking a line that isn't ticked changes nothing", async () => {
    const db = await newDb();

    await setLineKnown(db, "fatihah-1", false);

    expect(await getKnownLines(db)).toEqual(new Set());
  });
});

test("saved data is still there when the database is opened again", async () => {
  const dir = makeTempDir();
  try {
    const first = openNodeDb(dir.path("inabah.db"));
    await migrate(first);
    await setSetting(first, "theme", "dark");
    await setLineKnown(first, "tashahhud-1", true);
    first.close();

    const second = openNodeDb(dir.path("inabah.db"));
    await migrate(second);
    expect((await getSettings(second)).theme).toBe("dark");
    expect(await getKnownLines(second)).toEqual(new Set(["tashahhud-1"]));
    second.close();
  } finally {
    dir.remove();
  }
});
