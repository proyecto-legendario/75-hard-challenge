import { logicalDayKey, type DayKey } from '@/engine/dayKey';
import type { TaskDefinition, TaskLog } from '@/engine/types';

type TaskTarget = { taskId: string } | { title: string };

export type ChecklistChange = { target: TaskTarget } & (
  | { kind: 'checkbox'; completed: boolean }
  | { kind: 'counter'; operation: 'add' | 'set'; amount: number }
);

interface CheckInContext {
  attemptId: string;
  now: Date;
  dayEndMinutes: number;
  tasks: readonly TaskDefinition[];
  logs: readonly TaskLog[];
}

type ReviewItem =
  | { status: 'ready'; taskId: string; previous: number; proposed: number }
  | { status: 'unresolved'; reason: 'missing-task' | 'invalid-value' | 'duplicate-task' }
  | { status: 'unresolved'; reason: 'ambiguous-task'; taskIds: string[] };

export interface ChecklistReview {
  attemptId: string;
  dayKey: DayKey;
  items: ReviewItem[];
}

function normalizeTitle(title: string) {
  return title.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function prepareChecklistReview(
  context: CheckInContext,
  changes: readonly ChecklistChange[],
): ChecklistReview {
  const dayKey = logicalDayKey(context.now, context.dayEndMinutes);
  const values = new Map(
    context.logs.filter((log) => log.dayKey === dayKey).map((log) => [log.taskId, log.value]),
  );

  const items = changes.map((change): ReviewItem => {
    const target = change.target;
    const candidates = context.tasks.filter((task) => {
      if (task.type !== change.kind) return false;
      if ('taskId' in target) return task.id === target.taskId;
      const titles = typeof task.title === 'string' ? [task.title] : Object.values(task.title);
      return titles.some((title) => normalizeTitle(title) === normalizeTitle(target.title));
    });

    const [task] = candidates;
    if (!task) return { status: 'unresolved', reason: 'missing-task' };
    if (candidates.length > 1) {
      return {
        status: 'unresolved',
        reason: 'ambiguous-task',
        taskIds: candidates.map((candidate) => candidate.id),
      };
    }

    const previous = values.get(task.id) ?? 0;
    if (change.kind === 'checkbox') {
      return { status: 'ready', taskId: task.id, previous, proposed: Number(change.completed) };
    }
    const total = change.operation === 'add' ? previous + change.amount : change.amount;
    const proposed = Math.round(total * 1000) / 1000;
    if (!Number.isFinite(change.amount) || change.amount < 0 || !Number.isFinite(proposed)) {
      return { status: 'unresolved', reason: 'invalid-value' };
    }
    return { status: 'ready', taskId: task.id, previous, proposed };
  });

  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.status === 'ready') counts.set(item.taskId, (counts.get(item.taskId) ?? 0) + 1);
  }
  return {
    attemptId: context.attemptId,
    dayKey,
    items: items.map((item) =>
      item.status === 'ready' && (counts.get(item.taskId) ?? 0) > 1
        ? { status: 'unresolved', reason: 'duplicate-task' }
        : item,
    ),
  };
}

export function isChecklistReviewCurrent(review: ChecklistReview, context: CheckInContext) {
  if (
    review.attemptId !== context.attemptId ||
    review.dayKey !== logicalDayKey(context.now, context.dayEndMinutes)
  ) {
    return false;
  }

  return review.items.every(
    (item) =>
      item.status === 'unresolved' ||
      (context.logs.find((log) => log.dayKey === review.dayKey && log.taskId === item.taskId)
        ?.value ?? 0) === item.previous,
  );
}
