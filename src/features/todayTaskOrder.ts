import type { TaskDefinition } from '@/engine/types';

import { isWorkoutTask } from './exerciseLog';

function priority(task: TaskDefinition): number {
  if (isWorkoutTask(task)) return 0;
  if (task.id === 'reading' || task.logMaterial) return 1;
  if (task.id === 'diet') return 2;
  if (task.id === 'water') return 4;
  return 3;
}

export function orderTodayTasks(tasks: readonly TaskDefinition[]): TaskDefinition[] {
  return [...tasks].sort((a, b) => priority(a) - priority(b));
}
