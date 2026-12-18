/**
 * Versioned schema migrations, applied in order and tracked with
 * `PRAGMA user_version`. Append new steps; never edit a shipped one.
 *
 * Every table carries a UUID primary key plus created_at, updated_at and a
 * nullable deleted_at (epoch ms) so a future sync layer can merge records.
 */
export interface Migration {
  version: number;
  name: string;
  sql: string;
}

const common = `
  id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER`;

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial schema',
    sql: `
CREATE TABLE settings (${common},
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL
);

CREATE TABLE challenges (${common},
  source TEXT NOT NULL CHECK (source IN ('builtin', 'custom', 'imported')),
  name TEXT NOT NULL,
  definition_json TEXT NOT NULL
);

CREATE TABLE attempts (${common},
  challenge_id TEXT NOT NULL REFERENCES challenges(id),
  attempt_number INTEGER NOT NULL,
  definition_json TEXT NOT NULL,
  difficulty_json TEXT NOT NULL,
  start_day_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'completed', 'failed', 'abandoned')),
  ended_day_key TEXT,
  end_reason TEXT
);
CREATE INDEX attempts_status ON attempts(status) WHERE deleted_at IS NULL;

CREATE TABLE task_logs (${common},
  attempt_id TEXT NOT NULL REFERENCES attempts(id),
  day_key TEXT NOT NULL,
  task_id TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 0,
  text TEXT,
  source TEXT NOT NULL CHECK (source IN ('manual', 'health')),
  timer_started_at INTEGER,
  UNIQUE (attempt_id, day_key, task_id)
);

CREATE TABLE day_notes (${common},
  attempt_id TEXT NOT NULL REFERENCES attempts(id),
  day_key TEXT NOT NULL,
  text TEXT NOT NULL,
  UNIQUE (attempt_id, day_key)
);

CREATE TABLE photos (${common},
  attempt_id TEXT NOT NULL REFERENCES attempts(id),
  day_key TEXT NOT NULL,
  task_id TEXT,
  file_name TEXT NOT NULL,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX photos_attempt_day ON photos(attempt_id, day_key);

CREATE TABLE reminders (${common},
  kind TEXT NOT NULL CHECK (kind IN ('task', 'end_of_day')),
  task_id TEXT,
  time TEXT,
  lead_minutes INTEGER,
  enabled INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX reminders_kind_task ON reminders(kind, IFNULL(task_id, ''));
`,
  },
  {
    version: 2,
    name: 'reading materials',
    sql: `
CREATE TABLE reading_materials (${common},
  attempt_id TEXT NOT NULL REFERENCES attempts(id),
  day_key TEXT NOT NULL,
  task_id TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT,
  pages INTEGER,
  genre TEXT
);
CREATE INDEX reading_materials_attempt_day ON reading_materials(attempt_id, day_key);
`,
  },
  {
    version: 3,
    name: 'reading material summaries',
    sql: `ALTER TABLE reading_materials ADD COLUMN summary TEXT;`,
  },
  {
    version: 4,
    name: 'exercise log',
    sql: `
CREATE TABLE exercise_entries (${common},
  day_key TEXT NOT NULL,
  activity TEXT NOT NULL,
  minutes REAL NOT NULL CHECK (minutes > 0),
  health_id TEXT UNIQUE,
  started_at INTEGER
);
CREATE INDEX exercise_entries_day ON exercise_entries(day_key);
`,
  },
  {
    version: 5,
    name: 'daily check-in receipts',
    sql: `CREATE TABLE daily_check_in_receipts (${common});`,
  },
  {
    version: 6,
    name: 'exercise entries linked to a workout task',
    sql: `ALTER TABLE exercise_entries ADD COLUMN task_id TEXT;`,
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
