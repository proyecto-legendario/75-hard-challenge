import {
  backupFileName,
  backupPhotoNames,
  BACKUP_FORMAT,
  isSafePhotoName,
  nextBackupReminder,
  parseManifest,
  type BackupManifest,
} from '../backup';

const manifest: BackupManifest = {
  format: BACKUP_FORMAT,
  version: 1,
  schemaVersion: 6,
  appVersion: '1.0.0',
  createdAt: 1_766_000_000_000,
  counts: { attempts: 2, logs: 40, photos: 1 },
  photos: ['0b5c1c2e-6f1a-4e43-9a0e-75a8d0000003.jpg'],
};

describe('parseManifest', () => {
  it('accepts a valid manifest from this or an older schema', () => {
    expect(parseManifest(manifest, 6)).toEqual({ ok: true, manifest });
    expect(parseManifest({ ...manifest, schemaVersion: 3 }, 6).ok).toBe(true);
  });

  it('refuses backups from a newer schema or format', () => {
    expect(parseManifest({ ...manifest, schemaVersion: 7 }, 6)).toEqual({
      ok: false,
      reason: 'newer',
    });
    expect(parseManifest({ ...manifest, version: 2 }, 6)).toEqual({ ok: false, reason: 'newer' });
  });

  it('rejects malformed manifests and unsafe photo names', () => {
    for (const bad of [
      null,
      'manifest',
      { ...manifest, format: 'other' },
      { ...manifest, schemaVersion: 0 },
      { ...manifest, createdAt: -1 },
      { ...manifest, counts: { attempts: 1, logs: 1 } },
      { ...manifest, photos: ['../hardline.db'] },
      { ...manifest, photos: 'a.jpg' },
    ]) {
      expect(parseManifest(bad, 6)).toEqual({ ok: false, reason: 'invalid' });
    }
  });
});

describe('photo names', () => {
  it('allows only flat jpeg names', () => {
    expect(isSafePhotoName('abc-123_x.jpg')).toBe(true);
    expect(isSafePhotoName('ABC.JPEG')).toBe(true);
    expect(isSafePhotoName('../x.jpg')).toBe(false);
    expect(isSafePhotoName('dir/x.jpg')).toBe(false);
    expect(isSafePhotoName('x.png')).toBe(false);
    expect(isSafePhotoName('.jpg')).toBe(false);
  });

  it('lists each referenced photo once, sorted, without unsafe names', () => {
    expect(
      backupPhotoNames([
        { fileName: 'b.jpg' },
        { fileName: 'a.jpg' },
        { fileName: 'b.jpg' },
        { fileName: '../evil.jpg' },
      ]),
    ).toEqual(['a.jpg', 'b.jpg']);
  });
});

it('names the file after the local date', () => {
  expect(backupFileName(new Date(2026, 11, 8, 23, 59))).toBe('hardline-backup-2026-12-08.hardline');
});

describe('nextBackupReminder', () => {
  const firstUse = new Date(2026, 9, 1, 8, 0);
  const base = { enabled: true, lastBackupAt: null, firstUse };

  it('fires 30 days after the first attempt when there is no backup', () => {
    expect(nextBackupReminder({ ...base, now: new Date(2026, 9, 5) })).toEqual(
      new Date(2026, 9, 31, 10, 0),
    );
  });

  it('counts from the last backup', () => {
    const lastBackupAt = new Date(2026, 10, 20, 21, 0).getTime();
    expect(nextBackupReminder({ ...base, lastBackupAt, now: new Date(2026, 10, 25) })).toEqual(
      new Date(2026, 11, 20, 10, 0),
    );
  });

  it('rolls an overdue reminder forward a whole interval at a time', () => {
    // Due Oct 31 and Nov 30 have passed; the next is Dec 30, not tomorrow.
    expect(nextBackupReminder({ ...base, now: new Date(2026, 11, 18, 12) })).toEqual(
      new Date(2026, 11, 30, 10, 0),
    );
    // Due later today still fires today.
    expect(nextBackupReminder({ ...base, now: new Date(2026, 9, 31, 9, 59) })).toEqual(
      new Date(2026, 9, 31, 10, 0),
    );
  });

  it('plans nothing when disabled or without attempts', () => {
    expect(nextBackupReminder({ ...base, enabled: false, now: new Date(2026, 9, 5) })).toBeNull();
    expect(nextBackupReminder({ ...base, firstUse: null, now: new Date(2026, 9, 5) })).toBeNull();
  });
});
