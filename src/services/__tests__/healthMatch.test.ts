import { logicalDayKey, zoneWallClock } from '@/engine/dayKey';
import type { TaskDefinition } from '@/engine/types';

import { assignWorkouts, groupByDay, healthTaskLinks, matchWorkouts } from '../health/match';
import type { WorkoutSummary } from '../health/types';

const outdoorTask: TaskDefinition = {
  id: 'outdoor',
  type: 'checkbox',
  title: 'Outdoor',
  health: { kind: 'workout', minMinutes: 45, outdoor: true },
};
const anyTask: TaskDefinition = {
  id: 'any',
  type: 'checkbox',
  title: 'Any',
  health: { kind: 'workout', minMinutes: 45 },
};
const plain: TaskDefinition = { id: 'diet', type: 'checkbox', title: 'Diet' };

let n = 0;
const w = (
  minutes: number,
  indoor: boolean | null,
  start = '2027-01-10T10:00:00-05:00',
): WorkoutSummary => {
  const s = new Date(start);
  return {
    id: `w${n++}`,
    start: s,
    end: new Date(s.getTime() + minutes * 60000),
    durationMinutes: minutes,
    indoor,
  };
};

describe('matchWorkouts', () => {
  it('needs two distinct sessions for two workout tasks', () => {
    expect(matchWorkouts([outdoorTask, anyTask], [w(90, false)])).toEqual(new Set(['outdoor']));
    expect(matchWorkouts([outdoorTask, anyTask], [w(50, false), w(60, true)])).toEqual(
      new Set(['outdoor', 'any']),
    );
  });

  it('reserves outdoor sessions for the outdoor task', () => {
    // Indoor first in the list must not steal the outdoor slot.
    expect(matchWorkouts([anyTask, outdoorTask], [w(60, true), w(45, false)])).toEqual(
      new Set(['outdoor', 'any']),
    );
  });

  it('ignores short workouts and unknown-location workouts for outdoor tasks', () => {
    expect(matchWorkouts([outdoorTask], [w(44, false)])).toEqual(new Set());
    expect(matchWorkouts([outdoorTask], [w(60, null)])).toEqual(new Set());
    expect(matchWorkouts([anyTask], [w(60, null)])).toEqual(new Set(['any']));
  });

  it('never touches tasks without a health binding', () => {
    expect(matchWorkouts([plain], [w(60, false)])).toEqual(new Set());
  });
});

describe('assignWorkouts', () => {
  it('pairs each completed task with the workout that completed it', () => {
    const outdoor = w(50, false);
    const gym = w(60, true);
    expect(assignWorkouts([outdoorTask, anyTask], [gym, outdoor])).toEqual(
      new Map([
        ['outdoor', outdoor.id],
        ['any', gym.id],
      ]),
    );
  });

  it('leaves extra and unqualified workouts unassigned', () => {
    const indoor = w(60, true);
    const short = w(20, false);
    expect(assignWorkouts([outdoorTask, anyTask], [indoor, short])).toEqual(
      new Map([['any', indoor.id]]),
    );
  });
});

describe('healthTaskLinks', () => {
  it('links every workout in range to its task or to none', () => {
    const run = w(50, false);
    const walk = w(15, false);
    const before = w(60, false);
    const byDay = new Map([
      ['2027-01-09', [before]],
      ['2027-01-10', [walk, run]],
    ]);
    expect(healthTaskLinks([outdoorTask, anyTask], byDay, '2027-01-10', '2027-01-10')).toEqual([
      { healthId: walk.id, taskId: null },
      { healthId: run.id, taskId: 'outdoor' },
    ]);
  });
});

describe('groupByDay', () => {
  it('uses the custom day end', () => {
    const NY = zoneWallClock('America/New_York');
    const late = w(60, false, '2027-01-11T01:00:00-05:00');
    const groups = groupByDay([late], (d) => logicalDayKey(d, 180, NY));
    expect([...groups.keys()]).toEqual(['2027-01-10']);
  });
});
