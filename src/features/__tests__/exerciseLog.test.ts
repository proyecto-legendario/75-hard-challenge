import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import type { ExerciseRecord } from '@/data/repositories';
import { evaluateAttemptOnDay } from '@/engine/evaluate';

import { exerciseTotals, topExercise } from '../exerciseLog';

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
