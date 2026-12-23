import { openDatabaseAsync } from "expo-sqlite";

import { fromExpoDatabase, type Db } from "./db";
import { migrate } from "./migrations";

/** The database file, in the app's own storage on the device. */
export const DATABASE_NAME = "inabah.db";

/** Opens the app's database and brings its tables up to date. */
export async function openAppDatabase(): Promise<Db> {
  const database = await openDatabaseAsync(DATABASE_NAME);
  // Write-ahead logging: faster writes, and reads don't wait for them.
  await database.execAsync("PRAGMA journal_mode = WAL");
  const db = fromExpoDatabase(database);
  await migrate(db);
  return db;
}
