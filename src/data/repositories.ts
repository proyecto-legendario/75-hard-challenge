import type { ExerciseActivity } from '@/features/exerciseLog';
import type { DayKey } from '@/engine/dayKey';
import type { ChallengeDefinition, DifficultyRules } from '@/engine/types';

/**
 * Repository contracts. UI and state code depend on these, never on SQL, so
 * storage can change (or gain sync) without touching screens.
 */

export interface BaseRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
}

export type ChallengeSource = 'builtin' | 'custom' | 'imported';

export interface ChallengeRecord extends BaseRecord {
  source: ChallengeSource;
  definition: ChallengeDefinition;
}

export type AttemptStatusRecord = 'active' | 'completed' | 'failed' | 'abandoned';

export interface AttemptRecord extends BaseRecord {
  challengeId: string;
  attemptNumber: number;
  /** Snapshot at start: later edits to the challenge never rewrite history. */
  definition: ChallengeDefinition;
  difficulty: DifficultyRules;
  startDayKey: DayKey;
  status: AttemptStatusRecord;
  endedDayKey: DayKey | null;
  endReason: string | null;
}

export type LogSource = 'manual' | 'health';

export interface TaskLogRecord extends BaseRecord {
  attemptId: string;
  dayKey: DayKey;
  taskId: string;
  value: number;
  text: string | null;
  source: LogSource;
  timerStartedAt: number | null;
}

export interface DayNoteRecord extends BaseRecord {
  attemptId: string;
  dayKey: DayKey;
  text: string;
}

export interface PhotoRecord extends BaseRecord {
  attemptId: string;
  dayKey: DayKey;
  taskId: string | null;
  /** Relative to the photos directory; resolve with services/photos. */
  fileName: string;
  width: number;
  height: number;
}

export interface ExerciseInput {
  dayKey: DayKey;
  activity: ExerciseActivity;
  minutes: number;
  /**
   * Workout task the entry counts toward, or null for none. On an edit,
   * undefined keeps the current link. Apple Health imports get theirs from
   * `linkHealthTasks`.
   */
  taskId?: string | null;
}

export interface ExerciseRecord extends BaseRecord, ExerciseInput {
  taskId: string | null;
  healthId: string | null;
  startedAt: number | null;
}

export interface ExerciseRepository {
  list(): Promise<ExerciseRecord[]>;
  save(input: ExerciseInput & { id?: string }): Promise<void>;
  importWorkouts(
    entries: readonly (ExerciseInput & { healthId: string; startedAt: number })[],
  ): Promise<void>;
  /** Sets the workout task each Apple Health import counts toward (null: none). */
  linkHealthTasks(links: readonly { healthId: string; taskId: string | null }[]): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface MaterialRecord extends BaseRecord {
  attemptId: string;
  dayKey: DayKey;
  taskId: string;
  name: string;
  url: string | null;
  pages: number | null;
  genre: string | null;
  summary: string | null;
}

export type ReminderKind = 'task' | 'end_of_day';

export interface ReminderRecord extends BaseRecord {
  kind: ReminderKind;
  taskId: string | null;
  /** HH:MM local time (task reminders). */
  time: string | null;
  /** Minutes before the day end (end-of-day reminder). */
  leadMinutes: number | null;
  enabled: boolean;
}

export interface SettingsRepository {
  getAll(): Promise<Record<string, unknown>>;
  set(key: string, value: unknown): Promise<void>;
}

export interface ChallengeRepository {
  list(): Promise<ChallengeRecord[]>;
  get(id: string): Promise<ChallengeRecord | null>;
  /** Inserts or replaces by definition id. */
  save(definition: ChallengeDefinition, source: ChallengeSource): Promise<ChallengeRecord>;
  remove(id: string): Promise<void>;
}

export interface NewAttempt {
  challengeId: string;
  definition: ChallengeDefinition;
  difficulty: DifficultyRules;
  startDayKey: DayKey;
}

export interface AttemptRepository {
  list(): Promise<AttemptRecord[]>;
  get(id: string): Promise<AttemptRecord | null>;
  getActive(): Promise<AttemptRecord | null>;
  /** Creates the next attempt; ends any still-active one as abandoned first. */
  create(input: NewAttempt): Promise<AttemptRecord>;
  end(
    id: string,
    status: Exclude<AttemptStatusRecord, 'active'>,
    endedDayKey: DayKey,
    reason: string | null,
  ): Promise<void>;
  /** Moves a not-yet-started attempt's start day (e.g. "start today instead"). */
  updateStart(id: string, startDayKey: DayKey): Promise<void>;
}

export interface LogUpsert {
  attemptId: string;
  dayKey: DayKey;
  taskId: string;
  value: number;
  text?: string | null;
  source: LogSource;
  timerStartedAt?: number | null;
}

export interface ReviewedTaskValue {
  taskId: string;
  previous: number;
  proposed: number;
}

export interface LogRepository {
  applyCheckIn(
    requestId: string,
    attemptId: string,
    dayKey: DayKey,
    values: readonly ReviewedTaskValue[],
  ): Promise<'saved' | 'replayed' | 'stale'>;
  hasCheckIn(requestId: string): Promise<boolean>;
  listForAttempt(attemptId: string): Promise<TaskLogRecord[]>;
  upsert(input: LogUpsert): Promise<TaskLogRecord>;
}

export interface NoteRepository {
  listForAttempt(attemptId: string): Promise<DayNoteRecord[]>;
  upsert(attemptId: string, dayKey: DayKey, text: string): Promise<void>;
}

export interface NewPhoto {
  attemptId: string;
  dayKey: DayKey;
  taskId: string | null;
  fileName: string;
  width: number;
  height: number;
}

export interface PhotoRepository {
  listAll(): Promise<PhotoRecord[]>;
  listForAttempt(attemptId: string): Promise<PhotoRecord[]>;
  create(input: NewPhoto): Promise<PhotoRecord>;
  remove(id: string): Promise<void>;
}

export interface NewMaterial {
  attemptId: string;
  dayKey: DayKey;
  taskId: string;
  name: string;
  url: string | null;
  pages: number | null;
  genre: string | null;
  summary?: string | null;
}

export interface MaterialUpdate {
  name: string;
  url: string | null;
  pages: number | null;
  genre: string | null;
  summary?: string | null;
}

export interface MaterialRepository {
  listAll(): Promise<MaterialRecord[]>;
  create(input: NewMaterial): Promise<MaterialRecord>;
  update(id: string, input: MaterialUpdate): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ReminderUpsert {
  kind: ReminderKind;
  taskId: string | null;
  time: string | null;
  leadMinutes: number | null;
  enabled: boolean;
}

export interface ReminderRepository {
  list(): Promise<ReminderRecord[]>;
  upsert(input: ReminderUpsert): Promise<void>;
}

export interface Repositories {
  settings: SettingsRepository;
  challenges: ChallengeRepository;
  attempts: AttemptRepository;
  logs: LogRepository;
  notes: NoteRepository;
  photos: PhotoRepository;
  materials: MaterialRepository;
  exercise: ExerciseRepository;
  reminders: ReminderRepository;
  /** Dev tools / reset: soft-deletes nothing, wipes everything. */
  wipeAll(): Promise<void>;
}
