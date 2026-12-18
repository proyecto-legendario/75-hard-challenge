/**
 * Runs the real migrations and SQLite repositories against Node's built-in
 * SQLite, so SQL errors surface in CI instead of on a device.
 */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { BUILTIN_TEMPLATES } from '@/challenges/templates';

import type { SqlDatabase } from '../database';
import { MIGRATIONS } from '../migrations';
import { migrate, NewerSchemaError } from '../sqlite/open';
import { createSqliteRepositories } from '../sqlite/repositories';

jest.mock('../ids', () => ({
  newId: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('expo-sqlite', () => ({}));

function nodeDb(): SqlDatabase {
  const db = new DatabaseSync(':memory:');
  const args = (p: unknown[]) =>
    p.map((v) => (typeof v === 'boolean' ? Number(v) : v)) as SQLInputValue[];
  const database: SqlDatabase = {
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

async function setup() {
  const db = nodeDb();
  await migrate(db);
  return { db, repos: createSqliteRepositories(db) };
}

const hard = BUILTIN_TEMPLATES[0]!;

describe('migrations', () => {
  it('applies every step and records the version', async () => {
    const { db } = await setup();
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(MIGRATIONS.at(-1)?.version);
  });

  it('is idempotent', async () => {
    const { db } = await setup();
    await expect(migrate(db)).resolves.toBeUndefined();
  });

  it('refuses to run over a newer schema without touching it', async () => {
    const db = nodeDb();
    await db.execAsync('PRAGMA user_version = 99');
    await expect(migrate(db)).rejects.toBeInstanceOf(NewerSchemaError);
  });

  it('gives every table uuid, timestamps and soft-delete columns', async () => {
    const { db } = await setup();
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    for (const { name } of tables) {
      const cols = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${name})`)).map(
        (c) => c.name,
      );
      expect(cols).toEqual(
        expect.arrayContaining(['id', 'created_at', 'updated_at', 'deleted_at']),
      );
    }
  });
});

describe('repositories', () => {
  it('updates imported workouts by source ID and preserves hidden workouts on refresh', async () => {
    const { repos } = await setup();
    const workout = {
      healthId: 'health-workout',
      startedAt: 1,
      dayKey: '2026-12-11',
      activity: 'running' as const,
      minutes: 20,
    };
    await repos.exercise.importWorkouts([workout]);
    const [record] = await repos.exercise.list();
    expect(record).toMatchObject(workout);
    await repos.exercise.importWorkouts([{ ...workout, minutes: 25 }]);
    expect(await repos.exercise.list()).toEqual([
      expect.objectContaining({ id: record!.id, minutes: 25 }),
    ]);
    await expect(repos.exercise.save({ ...workout, id: record!.id })).rejects.toThrow();
    await repos.exercise.remove(record!.id);
    await repos.exercise.importWorkouts([workout]);
    expect(await repos.exercise.list()).toEqual([]);
  });

  it('lists manual entries by logical day and supports edits and local deletion', async () => {
    const { repos } = await setup();
    await repos.exercise.save({ dayKey: '2026-12-10', activity: 'running', minutes: 20 });
    await repos.exercise.save({ dayKey: '2026-12-11', activity: 'strength', minutes: 40 });
    const [latest, earlier] = await repos.exercise.list();
    expect(latest?.dayKey).toBe('2026-12-11');
    expect(earlier?.dayKey).toBe('2026-12-10');
    await repos.exercise.save({
      id: latest!.id,
      dayKey: latest!.dayKey,
      activity: 'walking',
      minutes: 10,
    });
    await repos.exercise.remove(earlier!.id);
    expect(await repos.exercise.list()).toEqual([
      expect.objectContaining({ id: latest!.id, activity: 'walking', minutes: 10, healthId: null }),
    ]);
  });

  it('links a manual entry to its workout task and keeps the link on edit', async () => {
    const { repos } = await setup();
    await repos.exercise.save({
      dayKey: '2026-12-11',
      activity: 'running',
      minutes: 45,
      taskId: 'workout-2',
    });
    await repos.exercise.save({ dayKey: '2026-12-11', activity: 'walking', minutes: 10 });
    const entries = await repos.exercise.list();
    const linked = entries.find((entry) => entry.activity === 'running');
    expect(linked?.taskId).toBe('workout-2');
    expect(entries.find((entry) => entry.activity === 'walking')?.taskId).toBeNull();
    await repos.exercise.save({
      id: linked!.id,
      dayKey: '2026-12-11',
      activity: 'hiking',
      minutes: 50,
    });
    expect(await repos.exercise.list()).toContainEqual(
      expect.objectContaining({ id: linked!.id, activity: 'hiking', taskId: 'workout-2' }),
    );
    await repos.exercise.save({
      id: linked!.id,
      dayKey: '2026-12-11',
      activity: 'hiking',
      minutes: 50,
      taskId: 'workout-outdoor',
    });
    expect(await repos.exercise.list()).toContainEqual(
      expect.objectContaining({ id: linked!.id, taskId: 'workout-outdoor' }),
    );
    await repos.exercise.save({
      id: linked!.id,
      dayKey: '2026-12-11',
      activity: 'hiking',
      minutes: 50,
      taskId: null,
    });
    expect(await repos.exercise.list()).toContainEqual(
      expect.objectContaining({ id: linked!.id, taskId: null }),
    );
  });

  it('links Apple Health imports to the task they completed', async () => {
    const { repos } = await setup();
    const workout = {
      healthId: 'health-run',
      startedAt: 1,
      dayKey: '2026-12-11',
      activity: 'running' as const,
      minutes: 50,
    };
    await repos.exercise.importWorkouts([workout, { ...workout, healthId: 'health-gym' }]);
    await repos.exercise.linkHealthTasks([
      { healthId: 'health-run', taskId: 'workout-outdoor' },
      { healthId: 'health-gym', taskId: null },
    ]);
    const byHealth = async () =>
      Object.fromEntries((await repos.exercise.list()).map((e) => [e.healthId, e.taskId]));
    expect(await byHealth()).toEqual({ 'health-run': 'workout-outdoor', 'health-gym': null });
    // Re-importing keeps the link; a later sync can move or clear it.
    await repos.exercise.importWorkouts([{ ...workout, minutes: 55 }]);
    expect((await byHealth())['health-run']).toBe('workout-outdoor');
    await repos.exercise.linkHealthTasks([{ healthId: 'health-run', taskId: null }]);
    expect(await byHealth()).toEqual({ 'health-run': null, 'health-gym': null });
  });

  it('links Apple Health imports to the task they completed', async () => {
    const { repos } = await setup();
    const workout = {
      healthId: 'health-run',
      startedAt: 1,
      dayKey: '2026-12-11',
      activity: 'running' as const,
      minutes: 50,
    };
    await repos.exercise.importWorkouts([workout, { ...workout, healthId: 'health-gym' }]);
    await repos.exercise.linkHealthTasks([
      { healthId: 'health-run', taskId: 'workout-outdoor' },
      { healthId: 'health-gym', taskId: null },
    ]);
    const byHealth = async () =>
      Object.fromEntries((await repos.exercise.list()).map((e) => [e.healthId, e.taskId]));
    expect(await byHealth()).toEqual({ 'health-run': 'workout-outdoor', 'health-gym': null });
    // Re-importing keeps the link; a later sync can move or clear it.
    await repos.exercise.importWorkouts([{ ...workout, minutes: 55 }]);
    expect((await byHealth())['health-run']).toBe('workout-outdoor');
    await repos.exercise.linkHealthTasks([{ healthId: 'health-run', taskId: null }]);
    expect(await byHealth()).toEqual({ 'health-run': null, 'health-gym': null });
  });

  it('stores and reads settings as JSON', async () => {
    const { repos } = await setup();
    await repos.settings.set('dayEndMinutes', 180);
    await repos.settings.set('dayEndMinutes', 120);
    await repos.settings.set('locale', null);
    expect(await repos.settings.getAll()).toEqual({ dayEndMinutes: 120, locale: null });
  });

  it('saves challenges and hides soft-deleted custom ones', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const custom = await repos.challenges.save({ ...hard, id: '', name: 'Mine' }, 'custom');
    expect(custom.id).not.toBe('');
    expect((await repos.challenges.list()).map((c) => c.source)).toEqual(['builtin', 'custom']);
    await repos.challenges.remove(custom.id);
    await repos.challenges.remove(hard.id); // built-ins cannot be removed
    expect((await repos.challenges.list()).map((c) => c.id)).toEqual([hard.id]);
  });

  it('numbers attempts and keeps only one active', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const difficulty = hard.difficulties[0]!;
    const a1 = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty,
      startDayKey: '2027-01-01',
    });
    await repos.attempts.end(a1.id, 'failed', '2027-01-03', 'missed');
    const a2 = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty,
      startDayKey: '2027-01-04',
    });
    const a3 = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty,
      startDayKey: '2027-01-05',
    });
    expect([a1.attemptNumber, a2.attemptNumber, a3.attemptNumber]).toEqual([1, 2, 3]);
    expect((await repos.attempts.getActive())?.id).toBe(a3.id);
    const all = await repos.attempts.list();
    expect(all.map((a) => a.status)).toEqual(['active', 'abandoned', 'failed']);
    expect(all[2]?.difficulty).toEqual(difficulty);
  });

  it('upserts one log per task per day', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const a = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: '2027-01-01',
    });
    await repos.logs.upsert({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'water',
      value: 3,
      source: 'manual',
    });
    const updated = await repos.logs.upsert({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'water',
      value: 8,
      source: 'manual',
    });
    expect(updated.value).toBe(8);
    expect(await repos.logs.listForAttempt(a.id)).toHaveLength(1);
  });

  it('saves reviewed values atomically and rejects stale and replayed requests', async () => {
    const { db, repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const dayKey = '2027-01-01';
    const attempt = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: dayKey,
    });
    const values = [
      { taskId: 'water', previous: 0, proposed: 2 },
      { taskId: 'diet', previous: 0, proposed: 1 },
    ];

    await db.execAsync(`CREATE TRIGGER reject_diet BEFORE INSERT ON task_logs
      WHEN NEW.task_id = 'diet' BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
    await expect(repos.logs.applyCheckIn('request', attempt.id, dayKey, values)).rejects.toThrow();
    expect(await repos.logs.hasCheckIn('request')).toBe(false);
    expect(await repos.logs.listForAttempt(attempt.id)).toEqual([]);

    await db.execAsync('DROP TRIGGER reject_diet');
    await expect(repos.logs.applyCheckIn('request', attempt.id, dayKey, values)).resolves.toBe(
      'saved',
    );
    expect(await repos.logs.hasCheckIn('request')).toBe(true);
    await expect(repos.logs.applyCheckIn('request', attempt.id, dayKey, values)).resolves.toBe(
      'replayed',
    );
    await expect(repos.logs.applyCheckIn('stale', attempt.id, dayKey, values)).resolves.toBe(
      'stale',
    );
    expect(await repos.logs.listForAttempt(attempt.id)).toHaveLength(2);
  });

  it('upserts notes, photos and reminders', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const a = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: '2027-01-01',
    });
    await repos.notes.upsert(a.id, '2027-01-01', 'first');
    await repos.notes.upsert(a.id, '2027-01-01', 'second');
    expect((await repos.notes.listForAttempt(a.id)).map((n) => n.text)).toEqual(['second']);

    const p = await repos.photos.create({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'photo',
      fileName: 'x.jpg',
      width: 10,
      height: 20,
    });
    expect(await repos.photos.listAll()).toHaveLength(1);
    await repos.photos.remove(p.id);
    expect(await repos.photos.listForAttempt(a.id)).toHaveLength(0);

    await repos.reminders.upsert({
      kind: 'end_of_day',
      taskId: null,
      time: null,
      leadMinutes: 60,
      enabled: true,
    });
    await repos.reminders.upsert({
      kind: 'end_of_day',
      taskId: null,
      time: null,
      leadMinutes: 30,
      enabled: false,
    });
    await repos.reminders.upsert({
      kind: 'task',
      taskId: 'water',
      time: '09:00',
      leadMinutes: null,
      enabled: true,
    });
    const reminders = await repos.reminders.list();
    expect(reminders).toHaveLength(2);
    expect(reminders.find((r) => r.kind === 'end_of_day')).toMatchObject({
      leadMinutes: 30,
      enabled: false,
    });
  });

  it('wipes everything', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    await repos.settings.set('x', 1);
    await repos.wipeAll();
    expect(await repos.challenges.list()).toEqual([]);
    expect(await repos.settings.getAll()).toEqual({});
  });

  it('creates, updates, and soft-deletes reading materials', async () => {
    const { repos } = await setup();
    await repos.challenges.save(hard, 'builtin');
    const a = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: '2027-01-01',
    });

    const m1 = await repos.materials.create({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'reading',
      name: 'Atomic Habits',
      url: 'https://jamesclear.com',
      pages: 12,
      genre: 'Productivity',
      summary: 'Small habits compound over time.',
    });
    const m2 = await repos.materials.create({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'reading',
      name: 'Deep Work',
      url: null,
      pages: null,
      genre: null,
    });

    expect((await repos.materials.listAll()).map((m) => m.name)).toEqual([
      'Atomic Habits',
      'Deep Work',
    ]);

    await repos.materials.update(m1.id, {
      name: 'Atomic Habits (2nd ed)',
      url: null,
      pages: 20,
      genre: 'Habits',
      summary: 'Revised notes.',
    });
    const afterUpdate = await repos.materials.listAll();
    expect(afterUpdate.find((m) => m.id === m1.id)).toMatchObject({
      name: 'Atomic Habits (2nd ed)',
      url: null,
      pages: 20,
      genre: 'Habits',
      summary: 'Revised notes.',
    });

    await repos.materials.remove(m2.id);
    const afterRemove = await repos.materials.listAll();
    expect(afterRemove.map((m) => m.id)).toEqual([m1.id]);

    await repos.materials.update(m1.id, {
      name: 'Atomic Habits (2nd ed)',
      url: null,
      pages: 20,
      genre: 'Habits',
      summary: null,
    });
    expect((await repos.materials.listAll()).find((m) => m.id === m1.id)?.summary).toBeNull();

    await repos.wipeAll();
    expect(await repos.materials.listAll()).toEqual([]);
  });

  it('upgrades a v1 database to v4 and preserves rows and nullable summaries', async () => {
    const db = nodeDb();
    await db.execAsync(MIGRATIONS[0]!.sql);
    await db.execAsync('PRAGMA user_version = 1');

    const reposV1 = createSqliteRepositories(db);
    await reposV1.challenges.save(hard, 'builtin');
    await reposV1.settings.set('dayEndMinutes', 120);
    const a = await reposV1.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: '2027-01-01',
    });

    await migrate(db);
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(version?.user_version).toBe(MIGRATIONS.at(-1)?.version);

    const upgradedRepos = createSqliteRepositories(db);
    expect((await upgradedRepos.settings.getAll()).dayEndMinutes).toBe(120);
    expect((await upgradedRepos.attempts.getActive())?.id).toBe(a.id);

    const created = await upgradedRepos.materials.create({
      attemptId: a.id,
      dayKey: '2027-01-01',
      taskId: 'reading',
      name: 'Meditations',
      url: null,
      pages: 10,
      genre: 'Philosophy',
    });
    expect((await upgradedRepos.materials.listAll()).map((m) => m.id)).toEqual([created.id]);
    expect((await upgradedRepos.materials.listAll())[0]?.summary).toBeNull();
  });

  it('preserves reading rows while adding the summary column to v2', async () => {
    const db = nodeDb();
    await db.execAsync(MIGRATIONS[0]!.sql);
    await db.execAsync(MIGRATIONS[1]!.sql);
    await db.execAsync('PRAGMA user_version = 2');
    const repos = createSqliteRepositories(db);
    await repos.challenges.save(hard, 'builtin');
    const attempt = await repos.attempts.create({
      challengeId: hard.id,
      definition: hard,
      difficulty: hard.difficulties[0]!,
      startDayKey: '2027-01-01',
    });
    const savedId = 'material-v2';
    await db.runAsync(
      `INSERT INTO reading_materials
       (id, created_at, updated_at, deleted_at, attempt_id, day_key, task_id, name, url, pages, genre)
       VALUES (?, 1, 1, NULL, ?, '2027-01-01', 'reading', 'Deep Work', NULL, 20, 'Focus')`,
      savedId,
      attempt.id,
    );
    await migrate(db);
    expect((await repos.materials.listAll()).find((m) => m.id === savedId)).toMatchObject({
      name: 'Deep Work',
      summary: null,
    });
  });
});
