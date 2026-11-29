import type { DayKey } from '@/engine/dayKey';
import type { TaskDefinition } from '@/engine/types';

import type { WorkoutSummary } from './types';

/**
 * Pure assignment of logged workouts to health-bound tasks for one logical
 * day. Each workout satisfies at most one task, so "two workouts, one
 * outdoors" needs two distinct sessions. Outdoor-only tasks pick first.
 */
export function matchWorkouts(
  tasks: readonly TaskDefinition[],
  workouts: readonly WorkoutSummary[],
): Set<string> {
  const bound = tasks
    .filter((t) => t.health?.kind === 'workout')
    .sort((a, b) => Number(Boolean(b.health?.outdoor)) - Number(Boolean(a.health?.outdoor)));
  // Longest first so a long outdoor session is not wasted on a short requirement.
  const pool = [...workouts].sort((a, b) => b.durationMinutes - a.durationMinutes);
  const used = new Set<string>();
  const done = new Set<string>();
  for (const task of bound) {
    const rule = task.health!;
    const candidates = pool.filter(
      (w) =>
        !used.has(w.id) &&
        w.durationMinutes >= rule.minMinutes &&
        (!rule.outdoor || w.indoor === false),
    );
    // Prefer the shortest qualifying workout to leave longer ones for later tasks.
    const pick = candidates[candidates.length - 1];
    if (pick) {
      used.add(pick.id);
      done.add(task.id);
    }
  }
  return done;
}

/** Groups workouts by the logical day their start belongs to. */
export function groupByDay(
  workouts: readonly WorkoutSummary[],
  dayKeyOf: (d: Date) => DayKey,
): Map<DayKey, WorkoutSummary[]> {
  const out = new Map<DayKey, WorkoutSummary[]>();
  for (const w of workouts) {
    const key = dayKeyOf(w.start);
    const list = out.get(key) ?? [];
    list.push(w);
    out.set(key, list);
  }
  return out;
}
