import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUILTIN_TEMPLATES } from '@/challenges/templates';

import { MIGRATIONS } from '../migrations';
import {
  backupCounts,
  passesQuickCheck,
  photoFileNames,
  replaceAllData,
  schemaVersion,
  snapshotDatabase,
} from '../sqlite/backup';
import { migrate } from '../sqlite/open';
import { createSqliteRepositories } from '../sqlite/repositories';
import { nodeDb } from '../testing/nodeDb';

jest.mock('../ids', () => ({
  newId: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('expo-sqlite', () => ({}));

const hard = BUILTIN_TEMPLATES[0]!;
let dir: string;
const opened: { close(): void }[] = [];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hardline-backup-'));
});
afterEach(() => {
  opened.splice(0).forEach((db) => db.close());
  rmSync(dir, { recursive: true, force: true });
});

async function database(name: string) {
  const db = nodeDb(join(dir, name));
  opened.push(db);
  await migrate(db);
  const repos = createSqliteRepositories(db);
  await repos.challenges.save(hard, 'builtin');
  return { db, repos };
}

async function fill(repos: Awaited<ReturnType<typeof database>>['repos'], start: string) {
  const attempt = await repos.attempts.create({
    challengeId: hard.id,
    definition: hard,
    difficulty: hard.difficulties[0]!,
    startDayKey: start,
  });
  await repos.logs.upsert({
    attemptId: attempt.id,
    dayKey: start,
    taskId: 'water',
    value: 4,
    source: 'manual',
  });
  await repos.photos.create({
    attemptId: attempt.id,
    dayKey: start,
    taskId: 'photo',
    fileName: `${attempt.id}.jpg`,
    width: 10,
    height: 10,
  });
  await repos.settings.set('dayEndMinutes', 120);
  return attempt;
}

describe('backup snapshot and restore', () => {
  it('replaces every row of the live database with the backup', async () => {
    const source = await database('source.db');
    const attempt = await fill(source.repos, '2027-01-01');
    await source.repos.exercise.save({ dayKey: '2027-01-01', activity: 'running', minutes: 45 });
    const path = join(dir, 'snapshot.db');
    await snapshotDatabase(source.db, path);

    const live = await database('live.db');
    await fill(live.repos, '2027-02-01');
    await live.repos.settings.set('locale', 'es');
    await replaceAllData(live.db, path);

    expect((await live.repos.attempts.list()).map((a) => a.id)).toEqual([attempt.id]);
    expect(await live.repos.logs.listForAttempt(attempt.id)).toHaveLength(1);
    expect(await live.repos.exercise.list()).toHaveLength(1);
    expect(await live.repos.settings.getAll()).toEqual({ dayEndMinutes: 120 });
    expect(await photoFileNames(live.db)).toEqual([{ fileName: `${attempt.id}.jpg` }]);
    expect(await backupCounts(live.db)).toEqual({ attempts: 1, logs: 1 });
    expect(await passesQuickCheck(live.db)).toBe(true);
    // The backup is detached again.
    await expect(live.db.getAllAsync('SELECT * FROM backup.attempts')).rejects.toThrow();
  });

  it('changes nothing when the backup breaks a foreign key', async () => {
    const source = await database('source.db');
    await fill(source.repos, '2027-01-01');
    const path = join(dir, 'snapshot.db');
    await snapshotDatabase(source.db, path);
    const broken = nodeDb(path);
    opened.push(broken);
    await broken.execAsync('PRAGMA foreign_keys = OFF; DELETE FROM attempts;');

    const live = await database('live.db');
    const kept = await fill(live.repos, '2027-02-01');
    await expect(replaceAllData(live.db, path)).rejects.toThrow();
    expect((await live.repos.attempts.list()).map((a) => a.id)).toEqual([kept.id]);
  });

  it('refuses a backup on another schema version', async () => {
    const old = nodeDb(join(dir, 'old.db'));
    opened.push(old);
    for (const m of MIGRATIONS.slice(0, -1)) {
      await old.execAsync(m.sql);
      await old.execAsync(`PRAGMA user_version = ${m.version}`);
    }
    const live = await database('live.db');
    const kept = await fill(live.repos, '2027-02-01');
    await expect(replaceAllData(live.db, join(dir, 'old.db'))).rejects.toThrow('schema');
    expect((await live.repos.attempts.list()).map((a) => a.id)).toEqual([kept.id]);

    // Migrating the older backup first makes it restorable.
    await migrate(old);
    expect(await schemaVersion(old)).toBe(MIGRATIONS.at(-1)?.version);
    await replaceAllData(live.db, join(dir, 'old.db'));
    expect(await live.repos.attempts.list()).toEqual([]);
  });
});
