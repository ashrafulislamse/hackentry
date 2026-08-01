declare module "node:sqlite" {
  export type TransactionCallback<T> = () => T;

  export class TransactionSync<T> {
    run(): T;
  }

  export class StatementSync {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number };
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
    transaction<T>(callback: TransactionCallback<T>): TransactionSync<T>;
  }
}
