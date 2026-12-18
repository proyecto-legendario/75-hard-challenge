import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import type { ExerciseRecord } from '@/data/repositories';
import { evaluateAttemptOnDay } from '@/engine/evaluate';

import {
  defaultExerciseTask,
  exerciseLimitError,
  exerciseTotals,
  isWorkoutTask,
  MAX_EXERCISES_PER_DAY,
  remainingExerciseMinutes,
  taskExerciseEntries,
  topExercise,
} from '../exerciseLog';

const startDayKey = '2026-12-10';
const todayKey = '2026-12-11';
const definition = BUILTIN_TEMPLATES[0]!;
const evaluation = evaluateAttemptOnDay({
  definition,
  rules: { ...definition.difficulties[0]!, onMiss: { type: 'continue' } },
  startDayKey,
  todayKey,
  logs: [],
});

function entry(
  activity: ExerciseRecord['activity'],
  minutes: number,
  dayKey = startDayKey,
): ExerciseRecord {
  return {
    id: activity,
    activity,
    minutes,
    dayKey,
    createdAt: 1,
    updatedAt: 1,
    startedAt: null,
    healthId: null,
    taskId: null,
  };
}

it('ranks up to three activities by total minutes with catalog-order ties', () => {
  expect(
    topExercise(
      [
        entry('running', 30, todayKey),
        entry('running', 10),
        entry('strength', 40),
        entry('walking', 10),
        entry('cycling', 1),
        entry('hiking', 100, '2026-12-09'),
        entry('basketball', 100, '2026-12-12'),
      ],
      evaluation,
    ),
  ).toEqual([
    { activity: 'strength', minutes: 40 },
    { activity: 'running', minutes: 40 },
    { activity: 'walking', minutes: 10 },
  ]);
});

it('excludes entries after the archived attempt end', () => {
  expect(topExercise([entry('running', 30, todayKey)], evaluation, startDayKey)).toEqual([]);
});

it('includes every activity for share sheets and combines manual and imported minutes', () => {
  expect(
    exerciseTotals(
      [
        entry('running', 25),
        { ...entry('running', 15), id: 'imported-run', healthId: 'workout' },
        entry('strength', 35),
        entry('walking', 20),
        entry('cycling', 10),
        entry('hiking', 60, todayKey),
      ],
      evaluation,
      startDayKey,
    ),
  ).toEqual([
    { activity: 'running', minutes: 40 },
    { activity: 'strength', minutes: 35 },
    { activity: 'walking', minutes: 20 },
    { activity: 'cycling', minutes: 10 },
  ]);
});

describe('daily exercise limits', () => {
  it('accepts an entry that fills the day to exactly 18 hours', () => {
    expect(exerciseLimitError([entry('running', 600)], 480)).toBeNull();
  });

  it('rejects minutes beyond the 18-hour daily total', () => {
    expect(exerciseLimitError([entry('running', 600)], 481)).toBe('tooManyMinutes');
    expect(exerciseLimitError([], 18 * 60 + 1)).toBe('tooManyMinutes');
    expect(exerciseLimitError([], 24 * 60)).toBe('tooManyMinutes');
  });

  it('rejects a new entry once the day holds 50 activities', () => {
    const full = Array.from({ length: MAX_EXERCISES_PER_DAY }, () => entry('walking', 1));
    expect(exerciseLimitError(full.slice(1), 1)).toBeNull();
    expect(exerciseLimitError(full, 1)).toBe('tooManyEntries');
  });

  it('reports the minutes left and never goes below zero', () => {
    expect(remainingExerciseMinutes([entry('running', 60), entry('strength', 30)])).toBe(990);
    expect(remainingExerciseMinutes([entry('hiking', 1200)])).toBe(0);
  });
});

describe('workout task entries', () => {
  it('treats only Apple Health workout-bound tasks as workout tasks', () => {
    const tasks = BUILTIN_TEMPLATES[0]!.tasks;
    expect(tasks.filter(isWorkoutTask).map(({ id }) => id)).toEqual([
      'workout-outdoor',
      'workout-2',
    ]);
  });

  it('keeps one task and day, oldest first, and skips unlinked entries', () => {
    const list = [
      { ...entry('running', 30, todayKey), id: 'c', taskId: 'workout-2' },
      { ...entry('strength', 20, todayKey), id: 'b', taskId: 'workout-outdoor' },
      { ...entry('walking', 15, todayKey), id: 'a', taskId: 'workout-2' },
      { ...entry('cycling', 40, startDayKey), id: 'old', taskId: 'workout-2' },
      { ...entry('hiking', 50, todayKey), id: 'health', taskId: null },
    ];
    expect(taskExerciseEntries(list, todayKey, 'workout-2').map(({ id }) => id)).toEqual([
      'a',
      'c',
    ]);
  });
});

describe('default task for a standalone entry', () => {
  const hard = BUILTIN_TEMPLATES[0]!.tasks;
  const linked = (taskId: string) => ({ dayKey: todayKey, taskId });

  it('sends outdoor activities to the outdoor task and the rest to the other', () => {
    expect(defaultExerciseTask(hard, [], todayKey, 'running')).toBe('workout-outdoor');
    expect(defaultExerciseTask(hard, [], todayKey, 'cycling')).toBe('workout-outdoor');
    expect(defaultExerciseTask(hard, [], todayKey, 'strength')).toBe('workout-2');
    expect(defaultExerciseTask(hard, [], todayKey, 'swimming')).toBe('workout-2');
    expect(defaultExerciseTask(hard, [], todayKey)).toBe('workout-outdoor');
  });

  it('falls back to any open task, then to none', () => {
    expect(defaultExerciseTask(hard, [linked('workout-2')], todayKey, 'strength')).toBe(
      'workout-outdoor',
    );
    expect(defaultExerciseTask(hard, [linked('workout-outdoor')], todayKey, 'running')).toBe(
      'workout-2',
    );
    expect(
      defaultExerciseTask(
        hard,
        [linked('workout-outdoor'), linked('workout-2')],
        todayKey,
        'running',
      ),
    ).toBeNull();
    // Entries on another day do not fill today's tasks.
    expect(defaultExerciseTask(hard, [linked('workout-2')], startDayKey, 'strength')).toBe(
      'workout-2',
    );
  });

  it('uses the single workout task of challenges without an outdoor rule', () => {
    const tasks = [{ id: 'workout', health: { kind: 'workout' as const, minMinutes: 45 } }];
    expect(defaultExerciseTask(tasks, [], todayKey, 'running')).toBe('workout');
    expect(defaultExerciseTask([{ id: 'diet' }], [], todayKey, 'running')).toBeNull();
  });
});
