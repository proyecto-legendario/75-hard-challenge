import type { DayKey } from './dayKey';

/** Current version of the portable challenge definition format. */
export const CHALLENGE_SCHEMA_VERSION = 1;

/** Plain text, or a map of locale code → text (built-in templates ship en + es). */
export type LocalizedText = string | Readonly<Record<string, string>>;

export type TaskType = 'checkbox' | 'counter' | 'timer' | 'photo' | 'note';

export interface HealthBinding {
  kind: 'workout';
  /** Minimum workout length that counts. */
  minMinutes: number;
  /** When true, only workouts not flagged as indoor count. */
  outdoor?: boolean;
}

export interface TaskDefinition {
  /** Stable within a definition; logs reference it. */
  id: string;
  type: TaskType;
  title: LocalizedText;
  description?: LocalizedText;
  /** counter: count to reach; timer: minutes to reach. Ignored for other types. */
  target?: number;
  /** counter only: increment per tap (default 1). */
  step?: number;
  unit?: LocalizedText;
  /** Optional tasks never count against a day. */
  optional?: boolean;
  /** Enables inline reading material logging under this task. */
  logMaterial?: boolean;
  health?: HealthBinding;
}

export type MissAction =
  { type: 'restart' } | { type: 'rollback'; days: number } | { type: 'continue' };

export interface DifficultyRules {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  /** Fraction (0–1] of required tasks needed for a day to pass. */
  passRatio: number;
  /** Failed days forgiven per attempt before `onMiss` applies. */
  allowedMisses: number;
  onMiss: MissAction;
}

export interface ChallengeDefinition {
  schemaVersion: typeof CHALLENGE_SCHEMA_VERSION;
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  durationDays: number;
  tasks: TaskDefinition[];
  difficulties: DifficultyRules[];
  defaultDifficultyId: string;
}

/** One task's recorded value on one logical day. */
export interface TaskLog {
  taskId: string;
  dayKey: DayKey;
  /** checkbox/photo: 0|1; counter: count; timer: seconds. */
  value: number;
  /** note text (note tasks). */
  text?: string | null;
}

/** Heatmap / calendar state of a single day. */
export type DayStatus = 'complete' | 'partial' | 'missed' | 'today' | 'upcoming';

/** What the rules did with a closed day. */
export type DayOutcome = 'pass' | 'grace' | 'rollback' | 'restart' | 'continue';

export interface DayEvaluation {
  dayKey: DayKey;
  /** 0-based calendar offset from the attempt start. */
  calendarIndex: number;
  /** Challenge day number shown to the user (credited days before it + 1). */
  dayNumber: number;
  isToday: boolean;
  completedRequired: number;
  requiredCount: number;
  completedTotal: number;
  taskCount: number;
  /** completedRequired / requiredCount (1 when nothing is required). */
  ratio: number;
  passed: boolean;
  allDone: boolean;
  status: DayStatus;
  /** Set for closed days only. */
  outcome?: DayOutcome;
  taskDone: Readonly<Record<string, boolean>>;
}

export interface ResetEvent {
  dayKey: DayKey;
  type: Exclude<DayOutcome, 'pass'>;
  /** Credited days removed (rollback) or lost (restart). */
  daysLost: number;
}

export type AttemptStatus = 'scheduled' | 'active' | 'completed' | 'failed';

export type ClockWarning = 'future-logs-ignored' | 'clock-moved-back';

export interface HeatmapCell {
  dayKey: DayKey;
  status: DayStatus;
  dayNumber: number;
}

export interface AttemptEvaluation {
  status: AttemptStatus;
  todayKey: DayKey;
  startDayKey: DayKey;
  durationDays: number;
  /** Day number of today in the challenge (1-based). Equals durationDays once completed. */
  dayNumber: number;
  /** Days that count toward the goal, including today when it already passes. */
  creditedDays: number;
  /** Days still to complete after today's progress. */
  remainingDays: number;
  /** Consecutive passed days ending today (or yesterday when today is still open). */
  currentStreak: number;
  bestStreak: number;
  missesUsed: number;
  missesAllowed: number;
  /** Closed days plus today, oldest first. */
  days: DayEvaluation[];
  today: DayEvaluation | null;
  resetEvents: ResetEvent[];
  /** Set when a `restart` miss failed the attempt. */
  failedOn?: { dayKey: DayKey; dayNumber: number };
  completedOn?: DayKey;
  /** Today passes and it is the final day. */
  finishesToday: boolean;
  daysUntilStart: number;
  /** Calendar from start through the projected finish (heatmap). */
  timeline: HeatmapCell[];
  clockWarnings: ClockWarning[];
}
