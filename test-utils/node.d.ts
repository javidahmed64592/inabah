// The parts of Node's built-in modules that the tests use, such as SQLite
// (Node 22.13 and later). Declared here so Node's types don't leak into the
// app's code.
declare module "node:sqlite" {
  type Value = string | number | bigint | null | Uint8Array;

  export class StatementSync {
    run(...params: Value[]): unknown;
    all(...params: Value[]): unknown[];
    get(...params: Value[]): unknown;
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}

declare module "node:fs" {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function mkdtempSync(prefix: string): string;
  export function mkdirSync(path: string, options: { recursive: true }): void;
  export function writeFileSync(path: string, data: string): void;
  export function readdirSync(
    path: string,
    options: { recursive: true },
  ): string[];
  export function rmSync(
    path: string,
    options: { recursive: boolean; force: boolean },
  ): void;
}

declare module "node:os" {
  export function tmpdir(): string;
}
