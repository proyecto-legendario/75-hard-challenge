import { isChecklistReviewCurrent, prepareChecklistReview } from '../dailyCheckIn';

const context = {
  attemptId: 'active',
  now: new Date(2026, 11, 12, 1),
  dayEndMinutes: 180,
  tasks: [
    { id: 'water', type: 'counter', title: { en: 'Water', es: 'Hidratación' } },
    { id: 'diet', type: 'checkbox', title: { en: 'Diet', es: 'Dieta' } },
    { id: 'reading-a', type: 'counter', title: 'Reading' },
    { id: 'reading-b', type: 'counter', title: 'Reading' },
  ] as const,
  logs: [
    { taskId: 'water', dayKey: '2026-12-11', value: 4 },
    { taskId: 'water', dayKey: '2026-12-12', value: 1 },
  ],
};

const addWater = {
  target: { title: ' HIDRATACION ' },
  kind: 'counter',
  operation: 'add',
  amount: 2,
} as const;

it('previews checkboxes and counter changes on the logical day', () => {
  const result = prepareChecklistReview(context, [
    addWater,
    { target: { title: 'Dieta' }, kind: 'checkbox', completed: true },
  ]);
  expect(result).toEqual({
    attemptId: 'active',
    dayKey: '2026-12-11',
    items: [
      { status: 'ready', taskId: 'water', previous: 4, proposed: 6 },
      { status: 'ready', taskId: 'diet', previous: 0, proposed: 1 },
    ],
  });
});

it('keeps unresolved inputs visible alongside a valid correction', () => {
  const result = prepareChecklistReview(context, [
    { ...addWater, operation: 'set', amount: 2 },
    { ...addWater, target: { title: 'Reading' } },
    { ...addWater, target: { taskId: 'missing' } },
    { ...addWater, target: { taskId: 'reading-a' }, amount: Infinity },
  ]);
  expect(result.items).toEqual([
    { status: 'ready', taskId: 'water', previous: 4, proposed: 2 },
    { status: 'unresolved', reason: 'ambiguous-task', taskIds: ['reading-a', 'reading-b'] },
    { status: 'unresolved', reason: 'missing-task' },
    { status: 'unresolved', reason: 'invalid-value' },
  ]);
});

it('requires review when two changes resolve to the same task', () => {
  const result = prepareChecklistReview(context, [
    addWater,
    { ...addWater, target: { taskId: 'water' }, operation: 'set' },
  ]);
  expect(result.items).toEqual([
    { status: 'unresolved', reason: 'duplicate-task' },
    { status: 'unresolved', reason: 'duplicate-task' },
  ]);
});

it('detects changes to the active attempt, day or recorded value during review', () => {
  const review = prepareChecklistReview(context, [addWater]);
  expect(isChecklistReviewCurrent(review, context)).toBe(true);
  expect(isChecklistReviewCurrent(review, { ...context, attemptId: 'restarted' })).toBe(false);
  expect(isChecklistReviewCurrent(review, { ...context, now: new Date(2026, 11, 12, 3) })).toBe(
    false,
  );
  expect(isChecklistReviewCurrent(review, { ...context, logs: [] })).toBe(false);
});
