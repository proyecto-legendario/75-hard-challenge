/**
 * Pure parts of the backup file (plan 029): the manifest, archive entry
 * names and file naming. The archive itself is built in services/backup.ts.
 */

export const BACKUP_FORMAT = 'hardline-backup';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_EXTENSION = 'hardline';
export const MANIFEST_ENTRY = 'manifest.json';
export const DATABASE_ENTRY = 'hardline.db';
export const PHOTOS_PREFIX = 'photos/';

export interface BackupCounts {
  attempts: number;
  logs: number;
  photos: number;
}

export interface BackupManifest {
  format: typeof BACKUP_FORMAT;
  version: number;
  /** `PRAGMA user_version` of the database in the archive. */
  schemaVersion: number;
  appVersion: string;
  /** Epoch milliseconds. */
  createdAt: number;
  counts: BackupCounts;
  /** Photo file names stored under `photos/`. */
  photos: string[];
}

export type ManifestResult =
  { ok: true; manifest: BackupManifest } | { ok: false; reason: 'invalid' | 'newer' };

/** Photo files are `<uuid>.jpg`; anything else could escape the photo folder. */
export function isSafePhotoName(name: string): boolean {
  return /^[A-Za-z0-9_-]{1,80}\.(jpg|jpeg)$/i.test(name);
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/**
 * Validates a parsed `manifest.json`. `latestSchema` is the newest schema this
 * build can migrate to: a backup from a newer build is refused as 'newer'.
 */
export function parseManifest(raw: unknown, latestSchema: number): ManifestResult {
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'invalid' };
  const m = raw as Record<string, unknown>;
  const counts = m.counts as Record<string, unknown> | undefined;
  if (
    m.format !== BACKUP_FORMAT ||
    !isCount(m.version) ||
    !isCount(m.schemaVersion) ||
    m.schemaVersion < 1 ||
    typeof m.appVersion !== 'string' ||
    !isCount(m.createdAt) ||
    !counts ||
    !isCount(counts.attempts) ||
    !isCount(counts.logs) ||
    !isCount(counts.photos) ||
    !Array.isArray(m.photos) ||
    !m.photos.every((name) => typeof name === 'string' && isSafePhotoName(name))
  ) {
    return { ok: false, reason: 'invalid' };
  }
  if (m.version > BACKUP_FORMAT_VERSION || m.schemaVersion > latestSchema) {
    return { ok: false, reason: 'newer' };
  }
  return {
    ok: true,
    manifest: {
      format: BACKUP_FORMAT,
      version: m.version,
      schemaVersion: m.schemaVersion,
      appVersion: m.appVersion,
      createdAt: m.createdAt,
      counts: { attempts: counts.attempts, logs: counts.logs, photos: counts.photos },
      photos: [...new Set(m.photos as string[])],
    },
  };
}

/** Photo names referenced by the database, safe and de-duplicated. */
export function backupPhotoNames(rows: readonly { fileName: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fileName))].filter(isSafePhotoName).sort();
}

/** `hardline-backup-2026-12-18.hardline`, using the device's local date. */
export function backupFileName(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  return `${BACKUP_FORMAT}-${day}.${BACKUP_EXTENSION}`;
}

/** Days between backups before the reminder fires again. */
export const BACKUP_REMINDER_DAYS = 30;
/** Local hour the backup reminder fires at. */
export const BACKUP_REMINDER_HOUR = 10;

/**
 * When the backup reminder fires next: `intervalDays` after the last backup
 * (or after `firstUse` when there is none) at `hour` local time, rolled
 * forward in whole intervals past `now`, so an overdue reminder fires at most
 * once per interval. Null when disabled or there is nothing to back up.
 */
export function nextBackupReminder(input: {
  now: Date;
  enabled: boolean;
  lastBackupAt: number | null;
  /** Start of the first attempt; null when the user has no attempts. */
  firstUse: Date | null;
  intervalDays?: number;
  hour?: number;
}): Date | null {
  const interval = input.intervalDays ?? BACKUP_REMINDER_DAYS;
  const hour = input.hour ?? BACKUP_REMINDER_HOUR;
  if (!input.enabled || !input.firstUse) return null;
  const base = input.lastBackupAt !== null ? new Date(input.lastBackupAt) : input.firstUse;
  const at = (days: number) =>
    new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, hour, 0, 0, 0);
  let days = interval;
  while (at(days).getTime() <= input.now.getTime()) days += interval;
  return at(days);
}
