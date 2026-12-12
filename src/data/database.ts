import type { SQLiteBindValue } from 'expo-sqlite';

/**
 * The subset of expo-sqlite the repositories rely on. Keeping it narrow lets
 * repositories run against any SQLite driver (tests, a future sync layer).
 */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: SQLiteBindValue[]): Promise<{ changes: number }>;
  getFirstAsync<T>(source: string, ...params: SQLiteBindValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SQLiteBindValue[]): Promise<T[]>;
  withExclusiveTransactionAsync(
    task: (db: Pick<SqlDatabase, 'getFirstAsync' | 'runAsync'>) => Promise<void>,
  ): Promise<void>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
