import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { defaultDatabaseDirectory, openDatabaseAsync } from 'expo-sqlite';
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';

import type { SqlDatabase } from '@/data/database';
import { MIGRATIONS } from '@/data/migrations';
import {
  backupCounts,
  passesQuickCheck,
  photoFileNames,
  replaceAllData,
  schemaVersion,
  snapshotDatabase,
} from '@/data/sqlite/backup';
import { migrate } from '@/data/sqlite/open';
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  backupFileName,
  backupPhotoNames,
  DATABASE_ENTRY,
  isSafePhotoName,
  MANIFEST_ENTRY,
  parseManifest,
  PHOTOS_PREFIX,
  type BackupManifest,
} from '@/features/backup';

import { photoDirectory } from './photos';
import { shareFile } from './share';

/**
 * Builds and restores the backup file (plan 029): a ZIP with the manifest, a
 * database snapshot and the progress photos. Nothing leaves the device unless
 * the user picks a destination in the share sheet.
 */

const SNAPSHOT_DB = 'backup-snapshot.db';
const STAGED_DB = 'restore-staged.db';
/** The whole archive is read into memory; refuse anything implausibly large. */
const MAX_BACKUP_BYTES = 512 * 1024 * 1024;
const SQLITE_HEADER = 'SQLite format 3\u0000';

const dbPath = (name: string) => `${String(defaultDatabaseDirectory).replace(/\/+$/, '')}/${name}`;
const dbFile = (name: string) => new File(`file://${encodeURI(dbPath(name))}`);

function removeDatabaseFile(name: string) {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const file = dbFile(name + suffix);
    if (file.exists) file.delete();
  }
}

/** Writes the backup archive to the cache and returns it with its manifest. */
export async function createBackupFile(
  db: SqlDatabase,
  now: Date,
): Promise<{ file: File; manifest: BackupManifest }> {
  removeDatabaseFile(SNAPSHOT_DB);
  await snapshotDatabase(db, dbPath(SNAPSHOT_DB));
  try {
    const entries: Zippable = {};
    const photos: string[] = [];
    const directory = photoDirectory();
    for (const name of backupPhotoNames(await photoFileNames(db))) {
      const photo = new File(directory, name);
      if (!photo.exists) continue;
      // JPEGs are already compressed: store them as they are.
      entries[PHOTOS_PREFIX + name] = [await photo.bytes(), { level: 0 }];
      photos.push(name);
    }
    const manifest: BackupManifest = {
      format: BACKUP_FORMAT,
      version: BACKUP_FORMAT_VERSION,
      schemaVersion: await schemaVersion(db),
      appVersion: Constants.expoConfig?.version ?? 'unknown',
      createdAt: now.getTime(),
      counts: { ...(await backupCounts(db)), photos: photos.length },
      photos,
    };
    entries[MANIFEST_ENTRY] = strToU8(JSON.stringify(manifest, null, 2));
    entries[DATABASE_ENTRY] = [await dbFile(SNAPSHOT_DB).bytes(), { level: 6 }];
    const file = new File(Paths.cache, backupFileName(now));
    if (file.exists) file.delete();
    file.create();
    await file.write(zipSync(entries));
    return { file, manifest };
  } finally {
    removeDatabaseFile(SNAPSHOT_DB);
  }
}

export async function shareBackupFile(file: File, dialogTitle: string): Promise<void> {
  try {
    await shareFile(file.uri, 'application/zip', 'public.zip-archive', dialogTitle);
  } finally {
    if (file.exists) file.delete();
  }
}

/** A validated backup waiting for the user's confirmation. */
export interface StagedBackup {
  manifest: BackupManifest;
  photos: Map<string, Uint8Array>;
  /** Photos the manifest lists but the archive lacks. */
  missingPhotos: number;
}

export type PickBackupResult =
  | { kind: 'ok'; backup: StagedBackup }
  | { kind: 'cancelled' }
  | { kind: 'invalid' }
  | { kind: 'newer' }
  | { kind: 'tooLarge' };

/**
 * Lets the user pick a backup file and validates it without touching any
 * data: the archive, the manifest, the database header, and the database
 * itself, migrated to this build's schema in a staging file.
 */
export async function pickBackup(): Promise<PickBackupResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  const picked = new File(asset.uri);
  try {
    if ((asset.size ?? picked.size ?? 0) > MAX_BACKUP_BYTES) return { kind: 'tooLarge' };
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(await picked.bytes(), {
        filter: ({ name }) =>
          name === MANIFEST_ENTRY ||
          name === DATABASE_ENTRY ||
          (name.startsWith(PHOTOS_PREFIX) && isSafePhotoName(name.slice(PHOTOS_PREFIX.length))),
      });
    } catch {
      return { kind: 'invalid' };
    }
    const manifestBytes = entries[MANIFEST_ENTRY];
    const database = entries[DATABASE_ENTRY];
    if (!manifestBytes || !database) return { kind: 'invalid' };
    let raw: unknown;
    try {
      raw = JSON.parse(strFromU8(manifestBytes));
    } catch {
      return { kind: 'invalid' };
    }
    const parsed = parseManifest(raw, MIGRATIONS.at(-1)?.version ?? 0);
    if (!parsed.ok) return { kind: parsed.reason };
    if (strFromU8(database.subarray(0, SQLITE_HEADER.length)) !== SQLITE_HEADER) {
      return { kind: 'invalid' };
    }
    if (!(await stageDatabase(database))) return { kind: 'invalid' };

    const photos = new Map<string, Uint8Array>();
    for (const name of parsed.manifest.photos) {
      const bytes = entries[PHOTOS_PREFIX + name];
      if (bytes) photos.set(name, bytes);
    }
    return {
      kind: 'ok',
      backup: {
        manifest: parsed.manifest,
        photos,
        missingPhotos: parsed.manifest.photos.length - photos.size,
      },
    };
  } finally {
    if (picked.exists) picked.delete();
  }
}

/** Writes the backup database to the staging file and migrates it. */
async function stageDatabase(bytes: Uint8Array): Promise<boolean> {
  removeDatabaseFile(STAGED_DB);
  const file = dbFile(STAGED_DB);
  file.create();
  await file.write(bytes);
  try {
    const staged = await openDatabaseAsync(STAGED_DB);
    try {
      await migrate(staged);
      return await passesQuickCheck(staged);
    } finally {
      await staged.closeAsync();
    }
  } catch {
    removeDatabaseFile(STAGED_DB);
    return false;
  }
}

export function discardStagedBackup(): void {
  removeDatabaseFile(STAGED_DB);
}

/**
 * Replaces all data with the staged backup. Photos are written first and the
 * database rows are swapped in one transaction; if that fails, the new photo
 * files are removed and the current data stays as it was.
 */
export async function applyStagedBackup(db: SqlDatabase, backup: StagedBackup): Promise<void> {
  const directory = photoDirectory();
  const written: File[] = [];
  try {
    for (const [name, bytes] of backup.photos) {
      const photo = new File(directory, name);
      if (photo.exists) continue;
      photo.create();
      await photo.write(bytes);
      written.push(photo);
    }
    await replaceAllData(db, dbPath(STAGED_DB));
  } catch (e) {
    for (const photo of written) if (photo.exists) photo.delete();
    throw e;
  }
  // The restored database no longer references the previous photos.
  const keep = new Set(backup.manifest.photos);
  for (const entry of directory.list()) {
    if (entry instanceof File && !keep.has(entry.name)) entry.delete();
  }
  discardStagedBackup();
}
