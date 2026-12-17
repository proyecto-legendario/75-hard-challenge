import type { IconName } from '@/components/Icon';
import type { ExerciseRecord } from '@/data/repositories';
import type { AttemptEvaluation, TaskDefinition } from '@/engine/types';

import type { DayKey } from '@/engine/dayKey';

export const exerciseActivities = [
  'strength',
  'walking',
  'running',
  'basketball',
  'hiking',
  'cycling',
  'swimming',
  'other',
] as const;

export type ExerciseActivity = (typeof exerciseActivities)[number];

/** A task whose drawer logs exercise: one bound to Apple Health workouts. */
export function isWorkoutTask(task: Pick<TaskDefinition, 'health'>): boolean {
  return task.health?.kind === 'workout';
}

/** Entries logged under one workout task on one logical day, oldest first. */
export function taskExerciseEntries<T extends Pick<ExerciseRecord, 'dayKey' | 'taskId'>>(
  entries: readonly T[],
  dayKey: DayKey,
  taskId: string,
): T[] {
  return entries.filter((entry) => entry.dayKey === dayKey && entry.taskId === taskId).reverse();
}

/** Most exercise minutes one logical day can hold, across all its entries. */
export const MAX_EXERCISE_MINUTES_PER_DAY = 18 * 60;
/** Most exercise entries one logical day can hold. */
export const MAX_EXERCISES_PER_DAY = 50;

export type ExerciseLimitError = 'tooManyEntries' | 'tooManyMinutes';

/**
 * Checks a manual entry against the per-day limits. `others` are the entries
 * already on the same day, without the one being edited.
 */
export function exerciseLimitError(
  others: readonly Pick<ExerciseRecord, 'minutes'>[],
  minutes: number,
): ExerciseLimitError | null {
  if (others.length >= MAX_EXERCISES_PER_DAY) return 'tooManyEntries';
  if (minutes > remainingExerciseMinutes(others)) return 'tooManyMinutes';
  return null;
}

/** Minutes still free on a day that already holds `entries`. */
export function remainingExerciseMinutes(entries: readonly Pick<ExerciseRecord, 'minutes'>[]) {
  const used = entries.reduce((sum, { minutes }) => sum + minutes, 0);
  return Math.max(0, MAX_EXERCISE_MINUTES_PER_DAY - used);
}

export const exerciseIcons: Record<ExerciseActivity, IconName> = {
  strength: 'dumbbell.fill',
  walking: 'figure.walk',
  running: 'shoe.fill',
  basketball: 'basketball.fill',
  hiking: 'figure.hiking',
  cycling: 'bicycle',
  swimming: 'figure.pool.swim',
  other: 'figure.mixed.cardio',
};

export function exerciseTotals(
  entries: readonly ExerciseRecord[],
  evaluation: AttemptEvaluation,
  endedDayKey?: DayKey | null,
) {
  const days = new Set(evaluation.days.map(({ dayKey }) => dayKey));
  if (evaluation.today) days.add(evaluation.today.dayKey);
  const totals = new Map<ExerciseActivity, number>();
  for (const { dayKey, activity, minutes } of entries) {
    if (!days.has(dayKey) || (endedDayKey && dayKey > endedDayKey)) continue;
    totals.set(activity, (totals.get(activity) ?? 0) + minutes);
  }
  return exerciseActivities
    .map((activity) => ({ activity, minutes: totals.get(activity) ?? 0 }))
    .filter(({ minutes }) => minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

export function topExercise(...args: Parameters<typeof exerciseTotals>) {
  return exerciseTotals(...args).slice(0, 3);
}
