import { exerciseRepo } from './exercise';
import { parseChallengeDefinition } from '@/challenges/schema';
import type { ChallengeDefinition, DifficultyRules } from '@/engine/types';

import type { SqlDatabase } from '../database';
import { newId } from '../ids';
import type {
  AttemptRecord,
  AttemptRepository,
  AttemptStatusRecord,
  ChallengeRecord,
  ChallengeRepository,
  ChallengeSource,
  DayNoteRecord,
  LogRepository,
  LogUpsert,
  LogSource,
  MaterialRecord,
  MaterialRepository,
  NoteRepository,
  PhotoRecord,
  PhotoRepository,
  ReminderKind,
  ReminderRecord,
  ReminderRepository,
  Repositories,
  SettingsRepository,
  TaskLogRecord,
} from '../repositories';

const now = () => Date.now();

interface ChallengeRow {
  id: string;
  created_at: number;
  updated_at: number;
  source: ChallengeSource;
  definition_json: string;
}

interface AttemptRow {
  id: string;
  created_at: number;
  updated_at: number;
  challenge_id: string;
  attempt_number: number;
  definition_json: string;
  difficulty_json: string;
  start_day_key: string;
  status: AttemptStatusRecord;
  ended_day_key: string | null;
  end_reason: string | null;
}

interface LogRow {
  id: string;
  created_at: number;
  updated_at: number;
  attempt_id: string;
  day_key: string;
  task_id: string;
  value: number;
  text: string | null;
  source: LogSource;
  timer_started_at: number | null;
}

interface NoteRow {
  id: string;
  created_at: number;
  updated_at: number;
  attempt_id: string;
  day_key: string;
  text: string;
}

interface PhotoRow {
  id: string;
  created_at: number;
  updated_at: number;
  attempt_id: string;
  day_key: string;
  task_id: string | null;
  file_name: string;
  width: number;
  height: number;
}

interface MaterialRow {
  id: string;
  created_at: number;
  updated_at: number;
  attempt_id: string;
  day_key: string;
  task_id: string;
  name: string;
  url: string | null;
  pages: number | null;
  genre: string | null;
  summary: string | null;
}

interface ReminderRow {
  id: string;
  created_at: number;
  updated_at: number;
  kind: ReminderKind;
  task_id: string | null;
  time: string | null;
  lead_minutes: number | null;
  enabled: number;
}

function parseDefinition(json: string): ChallengeDefinition | null {
  try {
    const r = parseChallengeDefinition(JSON.parse(json));
    return r.ok ? r.definition : null;
  } catch {
    return null;
  }
}

function toChallenge(row: ChallengeRow): ChallengeRecord | null {
  const definition = parseDefinition(row.definition_json);
  if (!definition) return null;
  // The row id is authoritative: imported files may carry any id.
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    source: row.source,
    definition: { ...definition, id: row.id },
  };
}

function toAttempt(row: AttemptRow): AttemptRecord | null {
  const definition = parseDefinition(row.definition_json);
  if (!definition) return null;
  let difficulty: DifficultyRules;
  try {
    difficulty = JSON.parse(row.difficulty_json) as DifficultyRules;
  } catch {
    return null;
  }
  // Re-validate the snapshot rules through the definition parser.
  const check = parseChallengeDefinition({
    ...definition,
    difficulties: [difficulty],
    defaultDifficultyId: difficulty.id,
  });
  if (!check.ok) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    challengeId: row.challenge_id,
    attemptNumber: row.attempt_number,
    definition,
    difficulty: check.definition.difficulties[0]!,
    startDayKey: row.start_day_key,
    status: row.status,
    endedDayKey: row.ended_day_key,
    endReason: row.end_reason,
  };
}

const toLog = (r: LogRow): TaskLogRecord => ({
  id: r.id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  attemptId: r.attempt_id,
  dayKey: r.day_key,
  taskId: r.task_id,
  value: r.value,
  text: r.text,
  source: r.source,
  timerStartedAt: r.timer_started_at,
});

const toNote = (r: NoteRow): DayNoteRecord => ({
  id: r.id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  attemptId: r.attempt_id,
  dayKey: r.day_key,
  text: r.text,
});

const toPhoto = (r: PhotoRow): PhotoRecord => ({
  id: r.id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  attemptId: r.attempt_id,
  dayKey: r.day_key,
  taskId: r.task_id,
  fileName: r.file_name,
  width: r.width,
  height: r.height,
});

const toMaterial = (r: MaterialRow): MaterialRecord => ({
  id: r.id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  attemptId: r.attempt_id,
  dayKey: r.day_key,
  taskId: r.task_id,
  name: r.name,
  url: r.url,
  pages: r.pages,
  genre: r.genre,
  summary: r.summary,
});

const toReminder = (r: ReminderRow): ReminderRecord => ({
  id: r.id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  kind: r.kind,
  taskId: r.task_id,
  time: r.time,
  leadMinutes: r.lead_minutes,
  enabled: r.enabled === 1,
});

function settingsRepo(db: SqlDatabase): SettingsRepository {
  return {
    async getAll() {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM settings WHERE deleted_at IS NULL',
      );
      const out: Record<string, unknown> = {};
      for (const r of rows) {
        try {
          out[r.key] = JSON.parse(r.value);
        } catch {
          // A corrupt value falls back to its default.
        }
      }
      return out;
    },
    async set(key, value) {
      const t = now();
      await db.runAsync(
        `INSERT INTO settings (id, created_at, updated_at, key, value) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, deleted_at = NULL`,
        newId(),
        t,
        t,
        key,
        JSON.stringify(value ?? null),
      );
    },
  };
}

function challengeRepo(db: SqlDatabase): ChallengeRepository {
  return {
    async list() {
      const rows = await db.getAllAsync<ChallengeRow>(
        "SELECT * FROM challenges WHERE deleted_at IS NULL ORDER BY source = 'builtin' DESC, created_at ASC",
      );
      return rows.map(toChallenge).filter((c): c is ChallengeRecord => c !== null);
    },
    async get(id) {
      const row = await db.getFirstAsync<ChallengeRow>(
        'SELECT * FROM challenges WHERE id = ? AND deleted_at IS NULL',
        id,
      );
      return row ? toChallenge(row) : null;
    },
    async save(definition, source) {
      const t = now();
      const id = definition.id || newId();
      const def: ChallengeDefinition = { ...definition, id };
      const name = typeof def.name === 'string' ? def.name : (Object.values(def.name)[0] ?? '');
      await db.runAsync(
        `INSERT INTO challenges (id, created_at, updated_at, source, name, definition_json)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, definition_json = excluded.definition_json,
           source = excluded.source, updated_at = excluded.updated_at, deleted_at = NULL`,
        id,
        t,
        t,
        source,
        name,
        JSON.stringify(def),
      );
      const saved = await this.get(id);
      if (!saved) throw new Error('Challenge save failed');
      return saved;
    },
    async remove(id) {
      const t = now();
      await db.runAsync(
        "UPDATE challenges SET deleted_at = ?, updated_at = ? WHERE id = ? AND source != 'builtin'",
        t,
        t,
        id,
      );
    },
  };
}

function attemptRepo(db: SqlDatabase): AttemptRepository {
  const repo: AttemptRepository = {
    async list() {
      const rows = await db.getAllAsync<AttemptRow>(
        'SELECT * FROM attempts WHERE deleted_at IS NULL ORDER BY attempt_number DESC',
      );
      return rows.map(toAttempt).filter((a): a is AttemptRecord => a !== null);
    },
    async get(id) {
      const row = await db.getFirstAsync<AttemptRow>(
        'SELECT * FROM attempts WHERE id = ? AND deleted_at IS NULL',
        id,
      );
      return row ? toAttempt(row) : null;
    },
    async getActive() {
      const row = await db.getFirstAsync<AttemptRow>(
        "SELECT * FROM attempts WHERE status = 'active' AND deleted_at IS NULL ORDER BY attempt_number DESC LIMIT 1",
      );
      return row ? toAttempt(row) : null;
    },
    async create(input) {
      const id = newId();
      await db.withTransactionAsync(async () => {
        const t = now();
        await db.runAsync(
          "UPDATE attempts SET status = 'abandoned', ended_day_key = ?, end_reason = 'replaced', updated_at = ? WHERE status = 'active' AND deleted_at IS NULL",
          input.startDayKey,
          t,
        );
        const max = await db.getFirstAsync<{ n: number | null }>(
          'SELECT MAX(attempt_number) AS n FROM attempts',
        );
        await db.runAsync(
          `INSERT INTO attempts (id, created_at, updated_at, challenge_id, attempt_number, definition_json,
             difficulty_json, start_day_key, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
          id,
          t,
          t,
          input.challengeId,
          (max?.n ?? 0) + 1,
          JSON.stringify(input.definition),
          JSON.stringify(input.difficulty),
          input.startDayKey,
        );
      });
      const created = await repo.get(id);
      if (!created) throw new Error('Attempt creation failed');
      return created;
    },
    async end(id, status, endedDayKey, reason) {
      await db.runAsync(
        "UPDATE attempts SET status = ?, ended_day_key = ?, end_reason = ?, updated_at = ? WHERE id = ? AND status = 'active'",
        status,
        endedDayKey,
        reason,
        now(),
        id,
      );
    },
    async updateStart(id, startDayKey) {
      await db.runAsync(
        "UPDATE attempts SET start_day_key = ?, updated_at = ? WHERE id = ? AND status = 'active'",
        startDayKey,
        now(),
        id,
      );
    },
  };
  return repo;
}

async function upsertLog(db: Pick<SqlDatabase, 'runAsync'>, input: LogUpsert) {
  const t = now();
  await db.runAsync(
    `INSERT INTO task_logs (id, created_at, updated_at, attempt_id, day_key, task_id, value, text, source, timer_started_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(attempt_id, day_key, task_id) DO UPDATE SET value = excluded.value, text = excluded.text,
           source = excluded.source, timer_started_at = excluded.timer_started_at,
           updated_at = excluded.updated_at, deleted_at = NULL`,
    newId(),
    t,
    t,
    input.attemptId,
    input.dayKey,
    input.taskId,
    input.value,
    input.text ?? null,
    input.source,
    input.timerStartedAt ?? null,
  );
}

function logRepo(db: SqlDatabase): LogRepository {
  return {
    async hasCheckIn(requestId) {
      return !!(await db.getFirstAsync(
        'SELECT id FROM daily_check_in_receipts WHERE id = ?',
        requestId,
      ));
    },
    async applyCheckIn(requestId, attemptId, dayKey, values) {
      let outcome: 'saved' | 'replayed' | 'stale' = 'stale';
      await db.withExclusiveTransactionAsync(async (tx) => {
        if (
          await tx.getFirstAsync('SELECT id FROM daily_check_in_receipts WHERE id = ?', requestId)
        ) {
          outcome = 'replayed';
          return;
        }
        const attempt = await tx.getFirstAsync(
          "SELECT id FROM attempts WHERE id = ? AND status = 'active' AND deleted_at IS NULL AND start_day_key <= ?",
          attemptId,
          dayKey,
        );
        if (!attempt || values.length === 0) return;

        const changes: LogUpsert[] = [];
        for (const value of values) {
          const log = await tx.getFirstAsync<LogRow>(
            'SELECT * FROM task_logs WHERE attempt_id = ? AND day_key = ? AND task_id = ? AND deleted_at IS NULL',
            attemptId,
            dayKey,
            value.taskId,
          );
          if ((log?.value ?? 0) !== value.previous) return;
          changes.push({
            attemptId,
            dayKey,
            taskId: value.taskId,
            value: value.proposed,
            text: log?.text,
            source: 'manual',
          });
        }
        for (const change of changes) await upsertLog(tx, change);
        const t = now();
        await tx.runAsync(
          'INSERT INTO daily_check_in_receipts (id, created_at, updated_at) VALUES (?, ?, ?)',
          requestId,
          t,
          t,
        );
        outcome = 'saved';
      });
      return outcome;
    },
    async listForAttempt(attemptId) {
      const rows = await db.getAllAsync<LogRow>(
        'SELECT * FROM task_logs WHERE attempt_id = ? AND deleted_at IS NULL ORDER BY updated_at ASC',
        attemptId,
      );
      return rows.map(toLog);
    },
    async upsert(input) {
      await upsertLog(db, input);
      const row = await db.getFirstAsync<LogRow>(
        'SELECT * FROM task_logs WHERE attempt_id = ? AND day_key = ? AND task_id = ?',
        input.attemptId,
        input.dayKey,
        input.taskId,
      );
      if (!row) throw new Error('Log save failed');
      return toLog(row);
    },
  };
}

function noteRepo(db: SqlDatabase): NoteRepository {
  return {
    async listForAttempt(attemptId) {
      const rows = await db.getAllAsync<NoteRow>(
        'SELECT * FROM day_notes WHERE attempt_id = ? AND deleted_at IS NULL',
        attemptId,
      );
      return rows.map(toNote);
    },
    async upsert(attemptId, dayKey, text) {
      const t = now();
      await db.runAsync(
        `INSERT INTO day_notes (id, created_at, updated_at, attempt_id, day_key, text) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(attempt_id, day_key) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at, deleted_at = NULL`,
        newId(),
        t,
        t,
        attemptId,
        dayKey,
        text,
      );
    },
  };
}

function photoRepo(db: SqlDatabase): PhotoRepository {
  return {
    async listAll() {
      const rows = await db.getAllAsync<PhotoRow>(
        'SELECT * FROM photos WHERE deleted_at IS NULL ORDER BY day_key ASC, created_at ASC',
      );
      return rows.map(toPhoto);
    },
    async listForAttempt(attemptId) {
      const rows = await db.getAllAsync<PhotoRow>(
        'SELECT * FROM photos WHERE attempt_id = ? AND deleted_at IS NULL ORDER BY day_key ASC, created_at ASC',
        attemptId,
      );
      return rows.map(toPhoto);
    },
    async create(input) {
      const t = now();
      const id = newId();
      await db.runAsync(
        `INSERT INTO photos (id, created_at, updated_at, attempt_id, day_key, task_id, file_name, width, height)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        t,
        t,
        input.attemptId,
        input.dayKey,
        input.taskId,
        input.fileName,
        Math.round(input.width),
        Math.round(input.height),
      );
      return { id, createdAt: t, updatedAt: t, ...input };
    },
    async remove(id) {
      const t = now();
      await db.runAsync('UPDATE photos SET deleted_at = ?, updated_at = ? WHERE id = ?', t, t, id);
    },
  };
}

function materialRepo(db: SqlDatabase): MaterialRepository {
  return {
    async listAll() {
      const rows = await db.getAllAsync<MaterialRow>(
        'SELECT * FROM reading_materials WHERE deleted_at IS NULL ORDER BY created_at ASC',
      );
      return rows.map(toMaterial);
    },
    async create(input) {
      const t = now();
      const id = newId();
      await db.runAsync(
        `INSERT INTO reading_materials (id, created_at, updated_at, attempt_id, day_key, task_id, name, url, pages, genre, summary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        t,
        t,
        input.attemptId,
        input.dayKey,
        input.taskId,
        input.name,
        input.url,
        input.pages,
        input.genre,
        input.summary ?? null,
      );
      return { id, createdAt: t, updatedAt: t, ...input, summary: input.summary ?? null };
    },
    async update(id, input) {
      const t = now();
      await db.runAsync(
        `UPDATE reading_materials SET name = ?, url = ?, pages = ?, genre = ?, summary = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`,
        input.name,
        input.url,
        input.pages,
        input.genre,
        input.summary ?? null,
        t,
        id,
      );
    },
    async remove(id) {
      const t = now();
      await db.runAsync(
        'UPDATE reading_materials SET deleted_at = ?, updated_at = ? WHERE id = ?',
        t,
        t,
        id,
      );
    },
  };
}

function reminderRepo(db: SqlDatabase): ReminderRepository {
  return {
    async list() {
      const rows = await db.getAllAsync<ReminderRow>(
        'SELECT * FROM reminders WHERE deleted_at IS NULL',
      );
      return rows.map(toReminder);
    },
    async upsert(input) {
      const t = now();
      await db.runAsync(
        `INSERT INTO reminders (id, created_at, updated_at, kind, task_id, time, lead_minutes, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(kind, IFNULL(task_id, '')) DO UPDATE SET time = excluded.time,
           lead_minutes = excluded.lead_minutes, enabled = excluded.enabled,
           updated_at = excluded.updated_at, deleted_at = NULL`,
        newId(),
        t,
        t,
        input.kind,
        input.taskId,
        input.time,
        input.leadMinutes,
        input.enabled ? 1 : 0,
      );
    },
  };
}

export function createSqliteRepositories(db: SqlDatabase): Repositories {
  return {
    settings: settingsRepo(db),
    challenges: challengeRepo(db),
    attempts: attemptRepo(db),
    logs: logRepo(db),
    notes: noteRepo(db),
    photos: photoRepo(db),
    materials: materialRepo(db),
    exercise: exerciseRepo(db),
    reminders: reminderRepo(db),
    async wipeAll() {
      await db.withTransactionAsync(async () => {
        for (const table of [
          'daily_check_in_receipts',
          'reading_materials',
          'exercise_entries',
          'task_logs',
          'day_notes',
          'photos',
          'attempts',
          'challenges',
          'reminders',
          'settings',
        ]) {
          await db.execAsync(`DELETE FROM ${table}`);
        }
      });
    },
  };
}
