import {
  CHALLENGE_SCHEMA_VERSION,
  type ChallengeDefinition,
  type DifficultyRules,
  type HealthBinding,
  type LocalizedText,
  type MissAction,
  type TaskDefinition,
  type TaskType,
} from '@/engine/types';

/**
 * Validation for the portable challenge JSON format (see docs/plans/005).
 * Hand-written so imports from other people's files get specific errors, and
 * unknown fields are dropped instead of stored.
 */

export const LIMITS = {
  minDuration: 1,
  maxDuration: 365,
  maxTasks: 12,
  maxTitleLength: 80,
  maxDescriptionLength: 400,
  maxTarget: 100000,
  maxDifficulties: 6,
} as const;

export const TASK_TYPES: readonly TaskType[] = ['checkbox', 'counter', 'timer', 'photo', 'note'];

export type ValidationErrorCode =
  | 'not-object'
  | 'newer-version'
  | 'bad-version'
  | 'bad-name'
  | 'bad-duration'
  | 'no-tasks'
  | 'too-many-tasks'
  | 'bad-task'
  | 'duplicate-task-id'
  | 'no-difficulties'
  | 'bad-difficulty'
  | 'bad-default-difficulty';

export interface ValidationError {
  code: ValidationErrorCode;
  /** JSON path, e.g. `tasks[2].target`. */
  path: string;
}

export type ParseResult =
  { ok: true; definition: ChallengeDefinition } | { ok: false; errors: ValidationError[] };

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function readText(v: unknown, maxLength: number): LocalizedText | null {
  if (typeof v === 'string') {
    const s = v.trim();
    return s.length > 0 && s.length <= maxLength ? s : null;
  }
  if (isObj(v)) {
    const out: Record<string, string> = {};
    for (const [lang, text] of Object.entries(v)) {
      if (!/^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(lang) || typeof text !== 'string') return null;
      const s = text.trim();
      if (s.length === 0 || s.length > maxLength) return null;
      out[lang] = s;
    }
    return Object.keys(out).length > 0 ? out : null;
  }
  return null;
}

function isPositive(v: unknown, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max;
}

function isInt(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

function readHealth(v: unknown): HealthBinding | null | undefined {
  if (v === undefined || v === null) return undefined;
  if (!isObj(v) || v.kind !== 'workout' || !isInt(v.minMinutes, 1, 600)) return null;
  if (v.outdoor !== undefined && typeof v.outdoor !== 'boolean') return null;
  return { kind: 'workout', minMinutes: v.minMinutes, ...(v.outdoor ? { outdoor: true } : {}) };
}

function readTask(v: unknown): TaskDefinition | null {
  if (!isObj(v)) return null;
  if (typeof v.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(v.id)) return null;
  if (typeof v.type !== 'string' || !TASK_TYPES.includes(v.type as TaskType)) return null;
  const type = v.type as TaskType;
  const title = readText(v.title, LIMITS.maxTitleLength);
  if (!title) return null;
  const task: TaskDefinition = { id: v.id, type, title };
  if (v.description !== undefined) {
    const d = readText(v.description, LIMITS.maxDescriptionLength);
    if (!d) return null;
    task.description = d;
  }
  if (type === 'counter' || type === 'timer') {
    if (!isPositive(v.target, LIMITS.maxTarget)) return null;
    task.target = v.target;
  }
  if (type === 'counter' && v.step !== undefined) {
    if (!isPositive(v.step, LIMITS.maxTarget)) return null;
    task.step = v.step;
  }
  if (v.unit !== undefined) {
    const u = readText(v.unit, 24);
    if (!u) return null;
    task.unit = u;
  }
  if (v.optional !== undefined) {
    if (typeof v.optional !== 'boolean') return null;
    if (v.optional) task.optional = true;
  }
  if (v.logMaterial !== undefined) {
    if (typeof v.logMaterial !== 'boolean') return null;
    if (v.logMaterial) task.logMaterial = true;
  }
  const health = readHealth(v.health);
  if (health === null) return null;
  if (health) {
    // Only check-style tasks can be completed by a logged workout.
    if (type !== 'checkbox') return null;
    task.health = health;
  }
  return task;
}

function readMissAction(v: unknown, duration: number): MissAction | null {
  if (!isObj(v)) return null;
  switch (v.type) {
    case 'restart':
      return { type: 'restart' };
    case 'continue':
      return { type: 'continue' };
    case 'rollback':
      return isInt(v.days, 1, duration) ? { type: 'rollback', days: v.days } : null;
    default:
      return null;
  }
}

function readDifficulty(v: unknown, duration: number): DifficultyRules | null {
  if (!isObj(v)) return null;
  if (typeof v.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(v.id)) return null;
  const name = readText(v.name, LIMITS.maxTitleLength);
  if (!name) return null;
  if (typeof v.passRatio !== 'number' || !(v.passRatio > 0 && v.passRatio <= 1)) return null;
  if (!isInt(v.allowedMisses, 0, duration)) return null;
  const onMiss = readMissAction(v.onMiss, duration);
  if (!onMiss) return null;
  const rules: DifficultyRules = {
    id: v.id,
    name,
    passRatio: v.passRatio,
    allowedMisses: v.allowedMisses,
    onMiss,
  };
  if (v.description !== undefined) {
    const d = readText(v.description, LIMITS.maxDescriptionLength);
    if (!d) return null;
    rules.description = d;
  }
  return rules;
}

/** Validates unknown JSON into a definition. Never throws. */
export function parseChallengeDefinition(input: unknown): ParseResult {
  const errors: ValidationError[] = [];
  if (!isObj(input)) return { ok: false, errors: [{ code: 'not-object', path: '' }] };

  const version = input.schemaVersion;
  if (
    typeof version === 'number' &&
    Number.isInteger(version) &&
    version > CHALLENGE_SCHEMA_VERSION
  ) {
    return { ok: false, errors: [{ code: 'newer-version', path: 'schemaVersion' }] };
  }
  if (version !== CHALLENGE_SCHEMA_VERSION) {
    return { ok: false, errors: [{ code: 'bad-version', path: 'schemaVersion' }] };
  }

  const name = readText(input.name, LIMITS.maxTitleLength);
  if (!name) errors.push({ code: 'bad-name', path: 'name' });

  const duration = input.durationDays;
  const durationOk = isInt(duration, LIMITS.minDuration, LIMITS.maxDuration);
  if (!durationOk) errors.push({ code: 'bad-duration', path: 'durationDays' });
  const safeDuration = durationOk ? duration : LIMITS.maxDuration;

  let description: LocalizedText | undefined;
  if (input.description !== undefined && input.description !== '') {
    description = readText(input.description, LIMITS.maxDescriptionLength) ?? undefined;
    if (!description) errors.push({ code: 'bad-name', path: 'description' });
  }

  const tasks: TaskDefinition[] = [];
  if (!Array.isArray(input.tasks) || input.tasks.length === 0) {
    errors.push({ code: 'no-tasks', path: 'tasks' });
  } else if (input.tasks.length > LIMITS.maxTasks) {
    errors.push({ code: 'too-many-tasks', path: 'tasks' });
  } else {
    const seen = new Set<string>();
    input.tasks.forEach((raw, i) => {
      const task = readTask(raw);
      if (!task) {
        errors.push({ code: 'bad-task', path: `tasks[${i}]` });
        return;
      }
      if (seen.has(task.id)) {
        errors.push({ code: 'duplicate-task-id', path: `tasks[${i}].id` });
        return;
      }
      seen.add(task.id);
      tasks.push(task);
    });
  }

  const difficulties: DifficultyRules[] = [];
  if (!Array.isArray(input.difficulties) || input.difficulties.length === 0) {
    errors.push({ code: 'no-difficulties', path: 'difficulties' });
  } else if (input.difficulties.length > LIMITS.maxDifficulties) {
    errors.push({ code: 'bad-difficulty', path: 'difficulties' });
  } else {
    const seen = new Set<string>();
    input.difficulties.forEach((raw, i) => {
      const d = readDifficulty(raw, safeDuration);
      if (!d || seen.has(d.id)) {
        errors.push({ code: 'bad-difficulty', path: `difficulties[${i}]` });
        return;
      }
      seen.add(d.id);
      difficulties.push(d);
    });
  }

  const defaultDifficultyId = input.defaultDifficultyId;
  if (
    typeof defaultDifficultyId !== 'string' ||
    !difficulties.some((d) => d.id === defaultDifficultyId)
  ) {
    errors.push({ code: 'bad-default-difficulty', path: 'defaultDifficultyId' });
  }

  const id =
    typeof input.id === 'string' && input.id.length > 0 && input.id.length <= 64 ? input.id : '';

  if (errors.length > 0 || !name || !durationOk || typeof defaultDifficultyId !== 'string') {
    return { ok: false, errors };
  }
  return {
    ok: true,
    definition: {
      schemaVersion: CHALLENGE_SCHEMA_VERSION,
      id,
      name,
      ...(description ? { description } : {}),
      durationDays: duration,
      tasks,
      difficulties,
      defaultDifficultyId,
    },
  };
}

/** Serialises a definition into the portable export envelope. */
export function serializeChallenge(definition: ChallengeDefinition): string {
  return JSON.stringify(definition, null, 2);
}

export function findDifficulty(
  definition: ChallengeDefinition,
  difficultyId: string | null | undefined,
): DifficultyRules {
  const found =
    definition.difficulties.find((d) => d.id === difficultyId) ??
    definition.difficulties.find((d) => d.id === definition.defaultDifficultyId) ??
    definition.difficulties[0];
  if (!found) throw new Error('Challenge has no difficulty rules');
  return found;
}
