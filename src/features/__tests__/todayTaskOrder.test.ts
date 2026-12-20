import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import type { TaskDefinition } from '@/engine/types';

import { orderTodayTasks } from '../todayTaskOrder';

const ids = (tasks: readonly TaskDefinition[]) => tasks.map((task) => task.id);

it.each([
  ['75 Hard', ['workout-outdoor', 'workout-2', 'reading', 'diet', 'photo', 'water']],
  ['75 Medium', ['workout', 'reading', 'diet', 'photo', 'water']],
  ['75 Soft', ['workout', 'reading', 'diet', 'water']],
] as const)('orders existing %s tasks without mutating their definition', (name, expected) => {
  const attemptTasks = BUILTIN_TEMPLATES.find(
    (definition) => typeof definition.name !== 'string' && definition.name.en === name,
  )!.tasks;
  const original = ids(attemptTasks);
  expect(ids(orderTodayTasks(attemptTasks))).toEqual(expected);
  expect(ids(attemptTasks)).toEqual(original);
});

it('preserves the order of uncategorized tasks and recognizes custom logging tasks', () => {
  const tasks: TaskDefinition[] = [
    { id: 'journal', type: 'note', title: 'Journal' },
    { id: 'book', type: 'counter', title: 'Book', logMaterial: true },
    { id: 'meditate', type: 'timer', title: 'Meditate' },
    {
      id: 'walk',
      type: 'checkbox',
      title: 'Walk',
      health: { kind: 'workout', minMinutes: 20 },
    },
  ];
  expect(ids(orderTodayTasks(tasks))).toEqual(['walk', 'book', 'journal', 'meditate']);
});

it('keeps workouts first within the completion groups as saved statuses change', () => {
  const tasks = orderTodayTasks(BUILTIN_TEMPLATES[2]!.tasks);
  const group = (done: Record<string, boolean>) => ({
    pending: ids(tasks.filter((task) => !done[task.id])),
    completed: ids(tasks.filter((task) => done[task.id])),
  });

  const restored = { diet: true, water: true };
  expect(group(restored)).toEqual({
    pending: ['workout', 'reading'],
    completed: ['diet', 'water'],
  });
  const completed = { ...restored, reading: true, workout: true };
  expect(group(completed)).toEqual({
    pending: [],
    completed: ['workout', 'reading', 'diet', 'water'],
  });
  expect(group({ ...completed, workout: false })).toEqual({
    pending: ['workout'],
    completed: ['reading', 'diet', 'water'],
  });
});
