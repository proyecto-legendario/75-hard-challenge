import { logicalDayKey, zoneWallClock } from '@/engine/dayKey';
import type { TaskDefinition } from '@/engine/types';

import { groupByDay, matchWorkouts } from '../health/match';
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

describe('groupByDay', () => {
  it('uses the custom day end', () => {
    const NY = zoneWallClock('America/New_York');
    const late = w(60, false, '2027-01-11T01:00:00-05:00');
    const groups = groupByDay([late], (d) => logicalDayKey(d, 180, NY));
    expect([...groups.keys()]).toEqual(['2027-01-10']);
  });
});
