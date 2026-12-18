import type { BackupCounts } from '@/features/backup';

import type { SqlDatabase } from '../database';

/**
 * Database side of backup and restore (plan 029). Paths are filesystem paths
 * (not file:// URIs), as SQLite's VACUUM INTO and ATTACH expect.
 */

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

async function userTables(db: SqlDatabase, schema: 'main' | 'backup'): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM ${schema}.sqlite_master
      WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
  );
  return rows.map((row) => row.name);
}

async function userVersion(db: SqlDatabase, schema: 'main' | 'backup'): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(`PRAGMA ${schema}.user_version`);
  return row?.user_version ?? 0;
}

export function schemaVersion(db: SqlDatabase): Promise<number> {
  return userVersion(db, 'main');
}

/** True when SQLite's quick integrity check finds no problems. */
export async function passesQuickCheck(db: SqlDatabase): Promise<boolean> {
  const rows = await db.getAllAsync<Record<string, unknown>>('PRAGMA quick_check');
  return rows.length === 1 && Object.values(rows[0]!)[0] === 'ok';
}

/** Writes a consistent copy of the whole database (WAL folded in) to `path`. */
export async function snapshotDatabase(db: SqlDatabase, path: string): Promise<void> {
  await db.runAsync('VACUUM INTO ?', path);
}

export async function backupCounts(db: SqlDatabase): Promise<Omit<BackupCounts, 'photos'>> {
  const count = async (table: string) =>
    (
      await db.getFirstAsync<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${table} WHERE deleted_at IS NULL`,
      )
    )?.n ?? 0;
  return { attempts: await count('attempts'), logs: await count('task_logs') };
}

/** File names of the photos the database still shows. */
export function photoFileNames(db: SqlDatabase): Promise<{ fileName: string }[]> {
  return db.getAllAsync<{ fileName: string }>(
    'SELECT file_name AS fileName FROM photos WHERE deleted_at IS NULL',
  );
}

/**
 * Replaces every row of the live database with the rows of the database file
 * at `path`, in one transaction: on any error nothing changes. The backup must
 * already be migrated to the live schema version.
 */
export async function replaceAllData(db: SqlDatabase, path: string): Promise<void> {
  await db.runAsync('ATTACH DATABASE ? AS backup', path);
  try {
    const [live, incoming, liveVersion, backupVersion] = await Promise.all([
      userTables(db, 'main'),
      userTables(db, 'backup'),
      userVersion(db, 'main'),
      userVersion(db, 'backup'),
    ]);
    if (liveVersion !== backupVersion || live.join() !== incoming.join()) {
      throw new Error('Backup schema does not match');
    }
    const columns = new Map<string, string>();
    for (const table of live) {
      const info = await db.getAllAsync<{ name: string }>(
        `PRAGMA main.table_info(${quote(table)})`,
      );
      columns.set(table, info.map((column) => quote(column.name)).join(', '));
    }
    await db.withTransactionAsync(async () => {
      // Checked at commit, so tables can be emptied and filled in any order.
      await db.execAsync('PRAGMA defer_foreign_keys = ON');
      for (const table of live) await db.execAsync(`DELETE FROM main.${quote(table)}`);
      for (const table of live) {
        const list = columns.get(table)!;
        await db.execAsync(
          `INSERT INTO main.${quote(table)} (${list}) SELECT ${list} FROM backup.${quote(table)}`,
        );
      }
    });
  } finally {
    await db.execAsync('DETACH DATABASE backup');
  }
}
