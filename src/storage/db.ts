import type { SQLiteDatabase } from "expo-sqlite";

export type SqlValue = string | number | null;

/**
 * The few database operations the storage layer uses. The app uses
 * expo-sqlite through `fromExpoDatabase`; tests use Node's SQLite through the
 * same interface, so they run against a real database.
 */
export interface Db {
  /** Runs one or more statements that return nothing. */
  exec(sql: string): Promise<void>;
  /** Runs one statement with `?` parameters. */
  run(sql: string, params?: SqlValue[]): Promise<void>;
  /** Every row a query returns. */
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  /** The first row a query returns, or null. */
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  /**
   * Runs `task` in one exclusive transaction: if it throws, everything it did
   * is undone and the error is passed on. Queries inside must use `tx`.
   */
  transaction(task: (tx: Db) => Promise<void>): Promise<void>;
}

type ExpoQueries = Pick<
  SQLiteDatabase,
  "execAsync" | "runAsync" | "getAllAsync" | "getFirstAsync"
>;

function wrap(queries: ExpoQueries, transaction: Db["transaction"]): Db {
  return {
    exec: (sql) => queries.execAsync(sql),
    run: async (sql, params = []) => {
      await queries.runAsync(sql, params);
    },
    all: (sql, params = []) => queries.getAllAsync(sql, params),
    first: (sql, params = []) => queries.getFirstAsync(sql, params),
    transaction,
  };
}

/** The storage layer's interface over an open expo-sqlite database. */
export function fromExpoDatabase(database: SQLiteDatabase): Db {
  return wrap(database, (task) =>
    database.withExclusiveTransactionAsync((txn) =>
      task(
        wrap(txn, () => {
          throw new Error("Transactions can't be nested.");
        }),
      ),
    ),
  );
}
