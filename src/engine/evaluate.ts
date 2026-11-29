import {
  addDays,
  compareDayKeys,
  diffDays,
  logicalDayKey,
  type DayKey,
  type WallClock,
} from './dayKey';
import type {
  AttemptEvaluation,
  AttemptStatus,
  ChallengeDefinition,
  ClockWarning,
  DayEvaluation,
  DayOutcome,
  DifficultyRules,
  HeatmapCell,
  ResetEvent,
  TaskDefinition,
  TaskLog,
} from './types';

/** Whether a single task's log satisfies the task. */
export function isTaskDone(task: TaskDefinition, log: TaskLog | undefined): boolean {
  if (!log) return false;
  switch (task.type) {
    case 'checkbox':
    case 'photo':
      return log.value >= 1;
    case 'counter':
      return log.value >= taskTarget(task);
    case 'timer':
      return log.value >= taskTarget(task) * 60;
    case 'note':
      return (log.text ?? '').trim().length > 0;
  }
}

/** Counter target (count) or timer target (minutes); at least 1. */
export function taskTarget(task: TaskDefinition): number {
  const t = task.target ?? 1;
  return Number.isFinite(t) && t > 0 ? t : 1;
}

/** Required tasks needed for a day to pass under `rules`. */
export function requiredToPass(requiredCount: number, rules: DifficultyRules): number {
  if (requiredCount === 0) return 0;
  const ratio = Math.min(1, Math.max(0, rules.passRatio));
  // Epsilon guards against 0.8 * 5 = 4.000000000000001.
  return Math.min(requiredCount, Math.max(1, Math.ceil(ratio * requiredCount - 1e-9)));
}

export interface EvaluateOnDayParams {
  definition: ChallengeDefinition;
  rules: DifficultyRules;
  startDayKey: DayKey;
  logs: readonly TaskLog[];
  /** The current logical day. */
  todayKey: DayKey;
  /** Highest logical day previously observed (detects the clock moving back). */
  lastSeenDayKey?: DayKey | null;
}

export interface EvaluateParams extends Omit<EvaluateOnDayParams, 'todayKey'> {
  now: Date;
  /** Day end in minutes from midnight (see dayKey.ts). */
  dayEndMinutes: number;
  wallClock?: WallClock;
}

/** Evaluates an attempt at an instant, using the custom day end. */
export function evaluateAttempt(params: EvaluateParams): AttemptEvaluation {
  const { now, dayEndMinutes, wallClock, ...rest } = params;
  return evaluateAttemptOnDay({ ...rest, todayKey: logicalDayKey(now, dayEndMinutes, wallClock) });
}

type LogIndex = Map<DayKey, Map<string, TaskLog>>;

function indexLogs(
  logs: readonly TaskLog[],
  taskIds: ReadonlySet<string>,
  startDayKey: DayKey,
  todayKey: DayKey,
): { index: LogIndex; futureIgnored: boolean } {
  const index: LogIndex = new Map();
  let futureIgnored = false;
  for (const log of logs) {
    if (!taskIds.has(log.taskId)) continue;
    if (compareDayKeys(log.dayKey, startDayKey) < 0) continue;
    if (compareDayKeys(log.dayKey, todayKey) > 0) {
      // Written while the clock was ahead; never let it count early.
      futureIgnored = true;
      continue;
    }
    let day = index.get(log.dayKey);
    if (!day) {
      day = new Map();
      index.set(log.dayKey, day);
    }
    day.set(log.taskId, log);
  }
  return { index, futureIgnored };
}

function evaluateDay(
  definition: ChallengeDefinition,
  rules: DifficultyRules,
  dayLogs: Map<string, TaskLog> | undefined,
  dayKey: DayKey,
  calendarIndex: number,
  dayNumber: number,
  isToday: boolean,
): DayEvaluation {
  const taskDone: Record<string, boolean> = {};
  let completedRequired = 0;
  let requiredCount = 0;
  let completedTotal = 0;
  for (const task of definition.tasks) {
    const done = isTaskDone(task, dayLogs?.get(task.id));
    taskDone[task.id] = done;
    if (done) completedTotal += 1;
    if (!task.optional) {
      requiredCount += 1;
      if (done) completedRequired += 1;
    }
  }
  const passed = completedRequired >= requiredToPass(requiredCount, rules);
  const allDone = completedRequired === requiredCount;
  const status = passed
    ? 'complete'
    : isToday
      ? 'today'
      : completedTotal > 0
        ? 'partial'
        : 'missed';
  return {
    dayKey,
    calendarIndex,
    dayNumber,
    isToday,
    completedRequired,
    requiredCount,
    completedTotal,
    taskCount: definition.tasks.length,
    ratio: requiredCount === 0 ? 1 : completedRequired / requiredCount,
    passed,
    allDone,
    status,
    taskDone,
  };
}

/**
 * Pure attempt evaluation for a given logical "today".
 *
 * Closed days (start … yesterday) are judged by the difficulty rules in
 * order. Today is open: it can still pass, so it never triggers a miss.
 */
export function evaluateAttemptOnDay(params: EvaluateOnDayParams): AttemptEvaluation {
  const { definition, rules, startDayKey, logs, todayKey, lastSeenDayKey } = params;
  const duration = Math.max(1, Math.floor(definition.durationDays));
  const taskIds = new Set(definition.tasks.map((t) => t.id));
  const { index, futureIgnored } = indexLogs(logs, taskIds, startDayKey, todayKey);

  const clockWarnings: ClockWarning[] = [];
  if (futureIgnored) clockWarnings.push('future-logs-ignored');
  if (lastSeenDayKey && compareDayKeys(lastSeenDayKey, todayKey) > 0) {
    clockWarnings.push('clock-moved-back');
  }

  const missesAllowed = Math.max(0, Math.floor(rules.allowedMisses));

  if (compareDayKeys(todayKey, startDayKey) < 0) {
    const timeline: HeatmapCell[] = [];
    for (let i = 0; i < duration; i += 1) {
      timeline.push({ dayKey: addDays(startDayKey, i), status: 'upcoming', dayNumber: i + 1 });
    }
    return {
      status: 'scheduled',
      todayKey,
      startDayKey,
      durationDays: duration,
      dayNumber: 1,
      creditedDays: 0,
      remainingDays: duration,
      currentStreak: 0,
      bestStreak: 0,
      missesUsed: 0,
      missesAllowed,
      days: [],
      today: null,
      resetEvents: [],
      finishesToday: false,
      daysUntilStart: diffDays(todayKey, startDayKey),
      timeline,
      clockWarnings,
    };
  }

  let credited = 0;
  let missesUsed = 0;
  let streak = 0;
  let bestStreak = 0;
  let status: AttemptStatus = 'active';
  let failedOn: AttemptEvaluation['failedOn'];
  let completedOn: DayKey | undefined;
  const days: DayEvaluation[] = [];
  const resetEvents: ResetEvent[] = [];

  const closedCount = diffDays(startDayKey, todayKey);
  for (let i = 0; i < closedCount; i += 1) {
    const dayKey = addDays(startDayKey, i);
    const dayNumber = credited + 1;
    const day = evaluateDay(definition, rules, index.get(dayKey), dayKey, i, dayNumber, false);
    let outcome: DayOutcome;

    if (day.passed) {
      outcome = 'pass';
      credited += 1;
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
      if (missesUsed < missesAllowed) {
        missesUsed += 1;
        credited += 1;
        outcome = 'grace';
        resetEvents.push({ dayKey, type: 'grace', daysLost: 0 });
      } else {
        const action = rules.onMiss;
        switch (action.type) {
          case 'restart':
            outcome = 'restart';
            resetEvents.push({ dayKey, type: 'restart', daysLost: credited });
            failedOn = { dayKey, dayNumber };
            status = 'failed';
            break;
          case 'rollback': {
            const lost = Math.min(credited, Math.max(0, Math.floor(action.days)));
            credited -= lost;
            outcome = 'rollback';
            resetEvents.push({ dayKey, type: 'rollback', daysLost: lost });
            break;
          }
          case 'continue':
            credited += 1;
            outcome = 'continue';
            resetEvents.push({ dayKey, type: 'continue', daysLost: 0 });
            break;
        }
      }
    }

    days.push({ ...day, outcome });
    if (status === 'failed') break;
    if (credited >= duration) {
      status = 'completed';
      completedOn = dayKey;
      break;
    }
  }

  let today: DayEvaluation | null = null;
  let finishesToday = false;
  let creditedWithToday = credited;
  let currentStreak = status === 'failed' ? 0 : streak;
  const timeline: HeatmapCell[] = days.map((d) => ({
    dayKey: d.dayKey,
    status: d.status,
    dayNumber: d.dayNumber,
  }));

  if (status === 'active') {
    today = evaluateDay(
      definition,
      rules,
      index.get(todayKey),
      todayKey,
      closedCount,
      credited + 1,
      true,
    );
    if (today.passed) {
      creditedWithToday += 1;
      currentStreak += 1;
      bestStreak = Math.max(bestStreak, currentStreak);
      finishesToday = creditedWithToday >= duration;
    }
    timeline.push({ dayKey: todayKey, status: today.status, dayNumber: today.dayNumber });
    const upcoming = Math.max(0, duration - credited - 1);
    for (let i = 1; i <= upcoming; i += 1) {
      timeline.push({
        dayKey: addDays(todayKey, i),
        status: 'upcoming',
        dayNumber: credited + 1 + i,
      });
    }
  }

  const dayNumber =
    status === 'completed'
      ? duration
      : status === 'failed' && failedOn
        ? failedOn.dayNumber
        : credited + 1;

  return {
    status,
    todayKey,
    startDayKey,
    durationDays: duration,
    dayNumber,
    creditedDays: creditedWithToday,
    remainingDays: Math.max(0, duration - creditedWithToday),
    currentStreak,
    bestStreak,
    missesUsed,
    missesAllowed,
    days: today ? [...days, today] : days,
    today,
    resetEvents,
    failedOn,
    completedOn,
    finishesToday,
    daysUntilStart: 0,
    timeline,
    clockWarnings,
  };
}
