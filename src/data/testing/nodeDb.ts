/**
 * Test-only SqlDatabase over Node's built-in SQLite, so the real migrations
 * and repositories run in Jest. Pass a file path for features that need a
 * file (VACUUM INTO, ATTACH); the default is an in-memory database.
 */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SqlDatabase } from '../database';

export function nodeDb(path = ':memory:'): SqlDatabase & { close(): void } {
  const db = new DatabaseSync(path);
  const args = (p: unknown[]) =>
    p.map((v) => (typeof v === 'boolean' ? Number(v) : v)) as SQLInputValue[];
  const database: SqlDatabase & { close(): void } = {
    close() {
      db.close();
    },
    async withExclusiveTransactionAsync(task) {
      await database.withTransactionAsync(() => task(database));
    },
    async execAsync(sql) {
      db.exec(sql);
    },
    async runAsync(sql, ...params) {
      const r = db.prepare(sql).run(...args(params));
      return { changes: Number(r.changes) };
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]) {
      return (db.prepare(sql).get(...args(params)) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]) {
      return db.prepare(sql).all(...args(params)) as T[];
    },
    async withTransactionAsync(task) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return database;
}
