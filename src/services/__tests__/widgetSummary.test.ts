import { evaluateAttemptOnDay } from '@/engine/evaluate';
import { addDays } from '@/engine/dayKey';
import type { ChallengeDefinition, TaskLog } from '@/engine/types';
import { THEME_PRESETS } from '@/theme/presets';

import { buildWidgetSummary, widgetGrid } from '../widgetSummary';

const def: ChallengeDefinition = {
  schemaVersion: 1,
  id: 'x',
  name: 'X',
  durationDays: 75,
  tasks: [{ id: 'a', type: 'checkbox', title: 'A' }],
  difficulties: [
    { id: 'soft', name: 'Soft', passRatio: 1, allowedMisses: 0, onMiss: { type: 'continue' } },
  ],
  defaultDifficultyId: 'soft',
};
const START = '2027-01-01';
const evalOn = (offset: number, logs: TaskLog[] = []) =>
  evaluateAttemptOnDay({
    definition: def,
    rules: def.difficulties[0]!,
    startDayKey: START,
    logs,
    todayKey: addDays(START, offset),
  });

describe('widgetGrid', () => {
  it('starts at day 1 early in the attempt', () => {
    expect(widgetGrid(evalOn(0))).toBe('t' + 'u'.repeat(27));
  });

  it('keeps today on the third row mid-attempt', () => {
    const logs = Array.from({ length: 40 }, (_, i) => ({
      taskId: 'a',
      dayKey: addDays(START, i),
      value: 1,
    }));
    const grid = widgetGrid(evalOn(40, logs));
    expect(grid).toHaveLength(28);
    expect(grid.indexOf('t')).toBe(20);
    expect(grid.slice(0, 20)).toBe('c'.repeat(20));
  });

  it('shows the last four weeks at the end', () => {
    const grid = widgetGrid(evalOn(74));
    expect(grid).toHaveLength(28);
    expect(grid.at(-1)).toBe('t');
    expect(grid.slice(0, 27)).toBe('m'.repeat(27));
  });
});

describe('buildWidgetSummary', () => {
  it('summarises today and carries both palettes', () => {
    const e = evalOn(2, [{ taskId: 'a', dayKey: addDays(START, 2), value: 1 }]);
    const s = buildWidgetSummary({
      now: 1,
      dayEndsAt: 2,
      evaluation: e,
      challengeName: 'X',
      tasks: [{ title: 'A', done: true, optional: false }],
      labels: {
        day: 'Day',
        of: 'of',
        streak: 'Streak',
        dayComplete: 'Done',
        newDay: 'New day',
        noChallenge: 'None',
        startsIn: 'Starts in',
        finished: 'Finished',
        restart: 'Restart',
        readingAdd: 'Add reading material',
      },
      light: THEME_PRESETS.ember.light,
      dark: THEME_PRESETS.ember.dark,
    });
    expect(s).toMatchObject({ state: 'active', dayNumber: 3, done: 1, total: 1, streak: 1 });
    expect(s.todayGridIndex).toBe(2);
    expect(s.grid[2]).toBe('c');
    expect(s.colors.dark.complete).toBe(THEME_PRESETS.ember.dark.heatComplete);
  });
});
