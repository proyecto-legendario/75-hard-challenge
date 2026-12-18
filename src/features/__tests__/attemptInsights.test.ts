import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import type { AttemptRecord, MaterialRecord, TaskLogRecord } from '@/data/repositories';
import { type DayKey } from '@/engine/dayKey';
import { evaluateAttemptOnDay } from '@/engine/evaluate';
import type { ChallengeDefinition } from '@/engine/types';

import { calculateAttemptInsights } from '../attemptInsights';

const [hard, medium, soft] = BUILTIN_TEMPLATES;
const metadata = { createdAt: 1, updatedAt: 1 };
const startDayKey = '2027-01-01';

function attempt(definition: ChallengeDefinition = hard!): AttemptRecord {
  return {
    ...metadata,
    id: 'attempt',
    challengeId: definition.id,
    attemptNumber: 1,
    definition,
    difficulty: { ...definition.difficulties[0]!, onMiss: { type: 'continue' } },
    startDayKey,
    status: 'active',
    endedDayKey: null,
    endReason: null,
  };
}

function evaluation(record: AttemptRecord, todayKey: DayKey = startDayKey) {
  return evaluateAttemptOnDay({
    definition: record.definition,
    rules: record.difficulty,
    startDayKey: record.startDayKey,
    todayKey,
    logs: [],
  });
}

function water(value: number, fields: Partial<TaskLogRecord> = {}): TaskLogRecord {
  return {
    ...metadata,
    id: 'water-log',
    attemptId: 'attempt',
    taskId: 'water',
    source: 'manual',
    dayKey: startDayKey,
    value,
    text: null,
    timerStartedAt: null,
    ...fields,
  };
}

function book(fields: Partial<MaterialRecord> = {}): MaterialRecord {
  return {
    ...metadata,
    id: 'book-entry',
    attemptId: 'attempt',
    taskId: 'reading',
    dayKey: startDayKey,
    name: 'Book',
    url: null,
    pages: null,
    genre: null,
    summary: null,
    ...fields,
  };
}

describe('calculateAttemptInsights', () => {
  it.each([
    [hard!, 3.785411784],
    [medium!, 4],
    [soft!, 4],
  ] as const)('converts the built-in water counter to liters (%o)', (definition, liters) => {
    const record = attempt(definition);
    const result = calculateAttemptInsights(record, evaluation(record), [water(8)], []);
    expect(result.averageWaterLiters).toBeCloseTo(liters, 9);
    expect(result.waterLoggedDays).toBe(1);
  });

  it('averages over logged days, including partial days and explicit zeroes', () => {
    const record = attempt(medium);
    const result = calculateAttemptInsights(
      record,
      evaluation(record, '2027-01-03'),
      [
        water(3),
        water(0, { dayKey: '2027-01-03' }),
        water(100, { dayKey: '2027-01-04' }),
        water(100, { attemptId: 'unrelated-attempt' }),
      ],
      [],
    );
    expect(result).toEqual({
      averageWaterLiters: 0.75,
      waterLoggedDays: 2,
      topGenres: [],
      totalPages: null,
    });
  });

  it('combines recognized custom water counters on the same day', () => {
    const record = attempt({
      ...hard!,
      id: 'custom',
      tasks: [
        { id: 'agua', title: 'Agua', type: 'counter', unit: '× 0,5 L' },
        { id: 'water', title: 'Water', type: 'counter', unit: 'mL' },
        { id: 'hydration', title: 'Hydration', type: 'counter', unit: 'glasses' },
        { id: 'milk', title: 'Milk', type: 'counter', unit: 'L' },
      ],
    });
    const result = calculateAttemptInsights(
      record,
      evaluation(record),
      [
        water(2, { taskId: 'agua' }),
        water(250),
        water(3, { taskId: 'hydration' }),
        water(3, { taskId: 'milk' }),
      ],
      [],
    );
    expect(result.averageWaterLiters).toBe(1.25);
    expect(result.waterLoggedDays).toBe(1);
  });

  it('counts pages independently of genres and ranks the top three categories', () => {
    const record = attempt();
    const books = [
      book({ id: '1', genre: 'Sci Fi', pages: 12 }),
      book({ id: '2', genre: ' sci   fi ' }),
      book({ id: '3', genre: 'History' }),
      book({ id: '4', genre: 'Biography' }),
      book({ id: '5', genre: 'Travel' }),
      book({ id: '6', pages: 3 }),
      book({ id: '7', genre: 'Other day', pages: 40, dayKey: '2027-01-02' }),
      book({ id: '8', genre: 'Wrong attempt', pages: 40, attemptId: 'other' }),
    ];
    const result = calculateAttemptInsights(record, evaluation(record), [], books);
    expect(result.topGenres).toEqual([
      { genre: 'Sci Fi', count: 2 },
      { genre: 'Biography', count: 1 },
      { genre: 'History', count: 1 },
    ]);
    expect(result.totalPages).toBe(15);
    expect(result.averageWaterLiters).toBeNull();
  });

  it('retains actual days beyond the projected duration and stops at the archived end', () => {
    const record = attempt({ ...soft!, durationDays: 2 });
    record.difficulty = { ...record.difficulty, onMiss: { type: 'rollback', days: 1 } };
    record.status = 'abandoned';
    record.endedDayKey = '2027-01-04';
    const endBook = book({ pages: 7, dayKey: '2027-01-04' });
    const result = calculateAttemptInsights(
      record,
      evaluation(record, '2027-01-05'),
      [water(3, { dayKey: '2027-01-04' }), water(100, { dayKey: '2027-01-05' })],
      [endBook, book({ pages: 40, dayKey: '2027-01-05' })],
    );
    expect(result.totalPages).toBe(7);
    expect(result.averageWaterLiters).toBe(1.5);
  });

  it('omits insights before a scheduled attempt begins', () => {
    const record = attempt();
    expect(
      calculateAttemptInsights(record, evaluation(record, '2026-12-31'), [water(1)], [book()]),
    ).toEqual({
      averageWaterLiters: null,
      waterLoggedDays: 0,
      topGenres: [],
      totalPages: null,
    });
  });
});
