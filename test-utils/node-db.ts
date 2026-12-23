import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";

import type { Db, SqlValue } from "@/storage/db";

export type NodeDb = Db & { close(): void };

/**
 * A real SQLite database for tests, through the same interface the app uses.
 * In memory unless given a file path, so a test can close it and open the
 * same file again, as the app does after a restart.
 */
export function openNodeDb(path = ":memory:"): NodeDb {
  const database = new DatabaseSync(path);

  const queries: Omit<Db, "transaction"> = {
    exec: async (sql) => {
      database.exec(sql);
    },
    run: async (sql, params: SqlValue[] = []) => {
      database.prepare(sql).run(...params);
    },
    all: async <T>(sql: string, params: SqlValue[] = []) =>
      database.prepare(sql).all(...params) as T[],
    first: async <T>(sql: string, params: SqlValue[] = []) =>
      (database.prepare(sql).get(...params) as T | undefined) ?? null,
  };

  return {
    ...queries,
    transaction: async (task) => {
      database.exec("BEGIN EXCLUSIVE");
      try {
        await task({
          ...queries,
          transaction: () => {
            throw new Error("Transactions can't be nested.");
          },
        });
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    close: () => database.close(),
  };
}

/** A fresh temporary folder for database files, and a way to remove it. */
export function makeTempDir(): {
  path: (name: string) => string;
  remove(): void;
} {
  const dir = mkdtempSync(`${tmpdir()}/inabah-test-`);
  return {
    path: (name) => `${dir}/${name}`,
    remove: () => rmSync(dir, { recursive: true, force: true }),
  };
}
