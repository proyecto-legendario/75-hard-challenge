import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';

import type { SqlDatabase } from '../database';
import { MIGRATIONS } from '../migrations';

export const DATABASE_NAME = 'hardline.db';

export class NewerSchemaError extends Error {
  constructor(found: number) {
    super(`Database schema ${found} is newer than this app supports`);
    this.name = 'NewerSchemaError';
  }
}

/** Applies pending migrations, each in its own transaction. */
export async function migrate(db: SqlDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
  // A downgrade (older build over newer data) must not touch the data.
  if (current > latest) throw new NewerSchemaError(current);
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(m.sql);
      await db.execAsync(`PRAGMA user_version = ${m.version}`);
    });
  }
}

export async function openAppDatabase(): Promise<SqlDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}

/** Dev tools only: wipes the database file. */
export async function deleteAppDatabase(): Promise<void> {
  await deleteDatabaseAsync(DATABASE_NAME);
}
