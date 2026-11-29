import { addDays, logicalDayKey, zoneWallClock, type DayKey } from '../dayKey';
import { evaluateAttempt, evaluateAttemptOnDay, isTaskDone, requiredToPass } from '../evaluate';
import type { ChallengeDefinition, DifficultyRules, TaskLog } from '../types';

const HARD: DifficultyRules = {
  id: 'hard',
  name: 'Hard',
  passRatio: 1,
  allowedMisses: 0,
  onMiss: { type: 'restart' },
};
const MEDIUM: DifficultyRules = {
  id: 'medium',
  name: 'Medium',
  passRatio: 1,
  allowedMisses: 3,
  onMiss: { type: 'rollback', days: 7 },
};
const SOFT: DifficultyRules = {
  id: 'soft',
  name: 'Soft',
  passRatio: 0.8,
  allowedMisses: 0,
  onMiss: { type: 'continue' },
};

function makeDefinition(durationDays = 75, taskCount = 5): ChallengeDefinition {
  return {
    schemaVersion: 1,
    id: 'test',
    name: 'Test',
    durationDays,
    tasks: Array.from({ length: taskCount }, (_, i) => ({
      id: `t${i}`,
      type: 'checkbox' as const,
      title: `Task ${i}`,
    })),
    difficulties: [HARD, MEDIUM, SOFT],
    defaultDifficultyId: 'hard',
  };
}

const START: DayKey = '2027-01-01';

/** Logs completing `count` tasks (all when omitted) on each given day offset. */
function logsFor(offsets: number[], def: ChallengeDefinition, count?: number): TaskLog[] {
  const n = count ?? def.tasks.length;
  return offsets.flatMap((o) =>
    def.tasks.slice(0, n).map((t) => ({ taskId: t.id, dayKey: addDays(START, o), value: 1 })),
  );
}

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

function run(
  def: ChallengeDefinition,
  rules: DifficultyRules,
  logs: TaskLog[],
  todayOffset: number,
  extra: { lastSeenDayKey?: DayKey } = {},
) {
  return evaluateAttemptOnDay({
    definition: def,
    rules,
    startDayKey: START,
    logs,
    todayKey: addDays(START, todayOffset),
    ...extra,
  });
}

describe('task completion', () => {
  const base = { dayKey: START, value: 0 };
  it('evaluates each task type', () => {
    expect(
      isTaskDone({ id: 'a', type: 'checkbox', title: 'a' }, { ...base, taskId: 'a', value: 1 }),
    ).toBe(true);
    expect(
      isTaskDone({ id: 'a', type: 'checkbox', title: 'a' }, { ...base, taskId: 'a', value: 0 }),
    ).toBe(false);
    expect(isTaskDone({ id: 'a', type: 'checkbox', title: 'a' }, undefined)).toBe(false);
    const counter = { id: 'c', type: 'counter' as const, title: 'c', target: 8 };
    expect(isTaskDone(counter, { ...base, taskId: 'c', value: 7 })).toBe(false);
    expect(isTaskDone(counter, { ...base, taskId: 'c', value: 8 })).toBe(true);
    const timer = { id: 'm', type: 'timer' as const, title: 'm', target: 45 };
    expect(isTaskDone(timer, { ...base, taskId: 'm', value: 45 * 60 - 1 })).toBe(false);
    expect(isTaskDone(timer, { ...base, taskId: 'm', value: 45 * 60 })).toBe(true);
    const note = { id: 'n', type: 'note' as const, title: 'n' };
    expect(isTaskDone(note, { ...base, taskId: 'n', text: '   ' })).toBe(false);
    expect(isTaskDone(note, { ...base, taskId: 'n', text: 'felt good' })).toBe(true);
    expect(
      isTaskDone({ id: 'p', type: 'photo', title: 'p' }, { ...base, taskId: 'p', value: 1 }),
    ).toBe(true);
  });

  it('computes the pass threshold from the ratio', () => {
    expect(requiredToPass(5, HARD)).toBe(5);
    expect(requiredToPass(5, SOFT)).toBe(4);
    expect(requiredToPass(4, SOFT)).toBe(4); // 3.2 rounds up
    expect(requiredToPass(0, HARD)).toBe(0);
    expect(requiredToPass(3, { ...SOFT, passRatio: 0.01 })).toBe(1);
  });
});

describe('hard mode', () => {
  const def = makeDefinition();

  it('starts at day 1 on the start day', () => {
    const r = run(def, HARD, [], 0);
    expect(r.status).toBe('active');
    expect(r.dayNumber).toBe(1);
    expect(r.today?.status).toBe('today');
    expect(r.days).toHaveLength(1);
    expect(r.remainingDays).toBe(75);
    expect(r.timeline).toHaveLength(75);
    expect(r.timeline[1]?.status).toBe('upcoming');
  });

  it('advances the day count and streak on perfect days', () => {
    const r = run(def, HARD, logsFor(range(0, 10), def), 10);
    expect(r.status).toBe('active');
    expect(r.dayNumber).toBe(11);
    expect(r.currentStreak).toBe(10);
    expect(r.creditedDays).toBe(10);
    expect(r.timeline).toHaveLength(75);
  });

  it('marks today complete as soon as every task is done', () => {
    const r = run(def, HARD, logsFor([0, 1, 2], def), 2);
    expect(r.today?.status).toBe('complete');
    expect(r.today?.passed).toBe(true);
    expect(r.currentStreak).toBe(3);
    expect(r.creditedDays).toBe(3);
    expect(r.remainingDays).toBe(72);
  });

  it('never fails the open day, even with nothing logged', () => {
    const r = run(def, HARD, logsFor([0], def), 1);
    expect(r.status).toBe('active');
    expect(r.resetEvents).toHaveLength(0);
  });

  it('fails the attempt on the first incomplete closed day', () => {
    const logs = [...logsFor([0, 1], def), ...logsFor([2], def, 4)];
    const r = run(def, HARD, logs, 3);
    expect(r.status).toBe('failed');
    expect(r.failedOn).toEqual({ dayKey: addDays(START, 2), dayNumber: 3 });
    expect(r.resetEvents).toEqual([{ dayKey: addDays(START, 2), type: 'restart', daysLost: 2 }]);
    expect(r.days.at(-1)?.status).toBe('partial');
    expect(r.today).toBeNull();
    expect(r.currentStreak).toBe(0);
    expect(r.bestStreak).toBe(2);
  });

  it('distinguishes partial and missed days', () => {
    const missed = run(def, HARD, [], 1);
    expect(missed.days[0]?.status).toBe('missed');
    const partial = run(def, HARD, logsFor([0], def, 1), 1);
    expect(partial.days[0]?.status).toBe('partial');
  });

  it('reports the first miss when the app is opened after several days', () => {
    const r = run(def, HARD, logsFor([0, 1], def), 9);
    expect(r.status).toBe('failed');
    expect(r.failedOn?.dayKey).toBe(addDays(START, 2));
    expect(r.days).toHaveLength(3); // stops judging at the failure
  });

  it('un-fails when a forgotten log is backfilled', () => {
    const before = run(def, HARD, logsFor([0, 1, 3], def), 4);
    expect(before.status).toBe('failed');
    const after = run(def, HARD, logsFor([0, 1, 2, 3], def), 4);
    expect(after.status).toBe('active');
    expect(after.dayNumber).toBe(5);
    expect(after.currentStreak).toBe(4);
  });

  it('completes after the final day closes', () => {
    const short = makeDefinition(3);
    const r = run(short, HARD, logsFor([0, 1, 2, 3, 4], short), 5);
    expect(r.status).toBe('completed');
    expect(r.completedOn).toBe(addDays(START, 2));
    expect(r.dayNumber).toBe(3);
    expect(r.remainingDays).toBe(0);
    expect(r.days).toHaveLength(3);
    expect(r.today).toBeNull();
  });

  it('flags the final day while it is still open', () => {
    const short = makeDefinition(3);
    const r = run(short, HARD, logsFor([0, 1, 2], short), 2);
    expect(r.status).toBe('active');
    expect(r.finishesToday).toBe(true);
    expect(r.remainingDays).toBe(0);
  });

  it('does not complete early when a missed final day would fail', () => {
    const short = makeDefinition(3);
    const r = run(short, HARD, logsFor([0, 1], short), 3);
    expect(r.status).toBe('failed');
  });
});

describe('medium mode (grace misses then rollback)', () => {
  const def = makeDefinition(20);

  it('forgives up to the allowed misses and keeps counting', () => {
    const logs = logsFor([0, 2, 4, 6], def); // misses on 1, 3, 5
    const r = run(def, MEDIUM, logs, 7);
    expect(r.status).toBe('active');
    expect(r.missesUsed).toBe(3);
    expect(r.dayNumber).toBe(8);
    expect(r.resetEvents.map((e) => e.type)).toEqual(['grace', 'grace', 'grace']);
    expect(r.days[1]?.outcome).toBe('grace');
    expect(r.currentStreak).toBe(1);
  });

  it('rolls back after the grace misses run out', () => {
    const passing = range(0, 12).filter((d) => ![1, 3, 5, 10].includes(d));
    const r = run(def, MEDIUM, logsFor(passing, def), 12);
    // 10 credited before day 10 (incl. 3 grace), rollback 7 → 3, then day 11 passes → 4.
    expect(r.resetEvents.at(-1)).toEqual({
      dayKey: addDays(START, 10),
      type: 'rollback',
      daysLost: 7,
    });
    expect(r.dayNumber).toBe(5);
    expect(r.status).toBe('active');
    // The attempt grows: 20 credited days still needed.
    expect(r.remainingDays).toBe(16);
  });

  it('never rolls back below zero', () => {
    const rules: DifficultyRules = { ...MEDIUM, allowedMisses: 0 };
    const r = run(def, rules, logsFor([0], def), 3);
    expect(r.resetEvents[0]).toEqual({ dayKey: addDays(START, 1), type: 'rollback', daysLost: 1 });
    expect(r.resetEvents[1]?.daysLost).toBe(0);
    expect(r.dayNumber).toBe(1);
  });

  it('restarts after grace when configured to', () => {
    const rules: DifficultyRules = { ...MEDIUM, allowedMisses: 1, onMiss: { type: 'restart' } };
    const r = run(def, rules, logsFor([0, 3], def), 4);
    expect(r.status).toBe('failed');
    expect(r.failedOn?.dayKey).toBe(addDays(START, 2));
  });
});

describe('soft mode (flexible tasks, no reset)', () => {
  const def = makeDefinition(10);

  it('passes a day at 80% of tasks', () => {
    const r = run(def, SOFT, logsFor([0], def, 4), 1);
    expect(r.days[0]?.passed).toBe(true);
    expect(r.days[0]?.allDone).toBe(false);
    expect(r.days[0]?.status).toBe('complete');
  });

  it('keeps going through misses without resetting', () => {
    const r = run(def, SOFT, logsFor([0, 2], def, 3), 5);
    expect(r.status).toBe('active');
    expect(r.dayNumber).toBe(6);
    expect(r.resetEvents.every((e) => e.type === 'continue' && e.daysLost === 0)).toBe(true);
    expect(r.currentStreak).toBe(0);
  });

  it('still completes on the calendar', () => {
    const r = run(def, SOFT, [], 10);
    expect(r.status).toBe('completed');
  });
});

describe('optional tasks', () => {
  it('ignores optional tasks for passing but counts them as progress', () => {
    const def = makeDefinition(10, 2);
    def.tasks[1] = { ...def.tasks[1]!, optional: true };
    const r = run(def, HARD, [{ taskId: 't0', dayKey: START, value: 1 }], 1);
    expect(r.days[0]?.passed).toBe(true);
    const onlyOptional = run(def, HARD, [{ taskId: 't1', dayKey: START, value: 1 }], 1);
    expect(onlyOptional.days[0]?.status).toBe('partial');
    expect(onlyOptional.status).toBe('failed');
  });

  it('passes every day when all tasks are optional', () => {
    const def = makeDefinition(3, 1);
    def.tasks[0] = { ...def.tasks[0]!, optional: true };
    expect(run(def, HARD, [], 3).status).toBe('completed');
  });
});

describe('scheduled start', () => {
  it('reports days until a future start', () => {
    const def = makeDefinition();
    const r = evaluateAttemptOnDay({
      definition: def,
      rules: HARD,
      startDayKey: START,
      logs: [],
      todayKey: addDays(START, -3),
    });
    expect(r.status).toBe('scheduled');
    expect(r.daysUntilStart).toBe(3);
    expect(r.timeline).toHaveLength(75);
    expect(r.timeline.every((c) => c.status === 'upcoming')).toBe(true);
  });
});

describe('robustness', () => {
  const def = makeDefinition(10, 2);

  it('ignores logs for unknown tasks and before the start', () => {
    const logs: TaskLog[] = [
      { taskId: 'ghost', dayKey: START, value: 1 },
      { taskId: 't0', dayKey: addDays(START, -1), value: 1 },
      { taskId: 't1', dayKey: addDays(START, -1), value: 1 },
    ];
    expect(run(def, HARD, logs, 1).status).toBe('failed');
  });

  it('uses the last log when duplicates exist', () => {
    const logs: TaskLog[] = [
      ...logsFor([0], def),
      { taskId: 't0', dayKey: START, value: 0 }, // unchecked later
    ];
    expect(run(def, HARD, logs, 0).today?.completedRequired).toBe(1);
  });
});

describe('device clock changes', () => {
  const def = makeDefinition(10, 2);

  it('ignores logs written while the clock was set ahead', () => {
    // Clock jumped to day 5, user checked in, clock corrected back to day 2.
    const logs = [...logsFor([0, 1, 2], def), ...logsFor([5], def)];
    const r = run(def, HARD, logs, 2, { lastSeenDayKey: addDays(START, 5) });
    expect(r.status).toBe('active');
    expect(r.dayNumber).toBe(3);
    expect(r.clockWarnings).toEqual(['future-logs-ignored', 'clock-moved-back']);
  });

  it('does not flag a normal forward progression', () => {
    const r = run(def, HARD, logsFor([0], def), 1, { lastSeenDayKey: START });
    expect(r.clockWarnings).toEqual([]);
  });

  it('judges skipped days when the clock jumps forward', () => {
    const r = run(def, HARD, logsFor([0], def), 4);
    expect(r.status).toBe('failed');
    expect(r.failedOn?.dayKey).toBe(addDays(START, 1));
  });
});

describe('custom day end through evaluateAttempt', () => {
  const def = makeDefinition(10, 1);
  const NY = zoneWallClock('America/New_York');
  const params = {
    definition: def,
    rules: HARD,
    startDayKey: START,
    dayEndMinutes: 180,
    wallClock: NY,
  };

  it('keeps yesterday open until the 03:00 day end', () => {
    // Day 1 (Jan 1) completed at 01:30 on Jan 2 — still Jan 1 logically.
    const loggedAt = new Date('2027-01-02T01:30:00-05:00');
    const key = logicalDayKey(loggedAt, 180, NY);
    expect(key).toBe(START);
    const logs = [{ taskId: 't0', dayKey: key, value: 1 }];
    const before = evaluateAttempt({ ...params, logs, now: new Date('2027-01-02T02:59:00-05:00') });
    expect(before.todayKey).toBe(START);
    expect(before.today?.passed).toBe(true);
    const after = evaluateAttempt({ ...params, logs, now: new Date('2027-01-02T03:00:00-05:00') });
    expect(after.todayKey).toBe('2027-01-02');
    expect(after.dayNumber).toBe(2);
    expect(after.status).toBe('active');
  });

  it('fails a day only after its boundary passes', () => {
    const logs: TaskLog[] = [];
    const open = evaluateAttempt({ ...params, logs, now: new Date('2027-01-02T02:00:00-05:00') });
    expect(open.status).toBe('active');
    const closed = evaluateAttempt({ ...params, logs, now: new Date('2027-01-02T03:01:00-05:00') });
    expect(closed.status).toBe('failed');
  });

  it('respects the day end across a DST change', () => {
    const dstStart = '2027-03-13'; // US spring forward: 2027-03-14 02:00
    const p = { ...params, startDayKey: dstStart, dayEndMinutes: 150 };
    const logs = [{ taskId: 't0', dayKey: dstStart, value: 1 }];
    const gap = evaluateAttempt({ ...p, logs, now: new Date('2027-03-14T01:59:00-05:00') });
    expect(gap.todayKey).toBe(dstStart);
    const afterGap = evaluateAttempt({ ...p, logs, now: new Date('2027-03-14T03:00:00-04:00') });
    expect(afterGap.todayKey).toBe('2027-03-14');
    expect(afterGap.status).toBe('active');
  });
});

describe('timezone changes', () => {
  const def = makeDefinition(10, 1);
  const NY = zoneWallClock('America/New_York');
  const LA = zoneWallClock('America/Los_Angeles');
  const TOKYO = zoneWallClock('Asia/Tokyo');
  const base = { definition: def, rules: HARD, startDayKey: START, dayEndMinutes: 0 };

  it('keeps logged days stable when travelling west', () => {
    // Logged Jan 1 in New York, then flew to LA; it is now 22:00 Jan 1 in LA.
    const logs = [{ taskId: 't0', dayKey: START, value: 1 }];
    const now = new Date('2027-01-02T06:00:00Z');
    expect(logicalDayKey(now, 0, NY)).toBe('2027-01-02');
    const r = evaluateAttempt({ ...base, logs, now, wallClock: LA });
    expect(r.todayKey).toBe(START);
    expect(r.today?.passed).toBe(true);
    expect(r.status).toBe('active');
  });

  it('detects the repeated day after a westward move as a clock move-back, without failing', () => {
    const logs = [
      { taskId: 't0', dayKey: START, value: 1 },
      { taskId: 't0', dayKey: '2027-01-02', value: 1 },
    ];
    const now = new Date('2027-01-02T07:00:00Z'); // 23:00 Jan 1 in LA
    const r = evaluateAttempt({ ...base, logs, now, wallClock: LA, lastSeenDayKey: '2027-01-02' });
    expect(r.status).toBe('active');
    expect(r.clockWarnings).toContain('clock-moved-back');
  });

  it('judges the skipped calendar day when crossing the date line eastward', () => {
    // Logged Jan 1 in LA, landed in Tokyo on Jan 3: Jan 2 was never lived locally.
    const logs = [{ taskId: 't0', dayKey: START, value: 1 }];
    const now = new Date('2027-01-02T20:00:00Z'); // 05:00 Jan 3 Tokyo
    const r = evaluateAttempt({ ...base, logs, now, wallClock: TOKYO });
    expect(r.todayKey).toBe('2027-01-03');
    // Documented limitation: the engine is calendar-based, so Jan 2 counts as missed.
    expect(r.status).toBe('failed');
    expect(r.failedOn?.dayKey).toBe('2027-01-02');
  });
});
