import {
  civilForLogicalTime,
  parseTime,
  planReminders,
  type ReminderPlanInput,
} from '../reminderPlan';

// TZ is America/New_York (jest.global-setup.js); toInstant defaults to device-local.
const base: ReminderPlanInput = {
  now: new Date(2027, 0, 10, 8, 0),
  dayEndMinutes: 0,
  todayKey: '2027-01-10',
  firstDayKey: '2027-01-01',
  lastDayKey: '2027-03-16',
  tasks: [
    { id: 'water', title: 'Water' },
    { id: 'reading', title: 'Read' },
  ],
  todayDone: { water: false, reading: false },
  todayRemaining: 2,
  taskReminders: [
    { taskId: 'water', time: '09:00', enabled: true },
    { taskId: 'reading', time: '21:00', enabled: true },
  ],
  endOfDay: { enabled: true, leadMinutes: 90 },
  horizonDays: 3,
  maxPending: 60,
  text: {
    taskTitle: (t) => t,
    taskBody: (t) => `Time for ${t}`,
    endOfDayTitle: 'Day ends soon',
    endOfDayBodyToday: (n, at) => `${n} left before ${at}`,
    endOfDayBodyFuture: (at) => `Ends at ${at}`,
  },
  formatDayEnd: '12:00 AM',
};

const ids = (input: ReminderPlanInput) => planReminders(input).map((r) => r.id);

describe('planReminders', () => {
  it('plans task and end-of-day reminders for the horizon, soonest first', () => {
    const plan = planReminders(base);
    expect(plan.map((r) => r.id)).toEqual([
      'task-water-2027-01-10',
      'task-reading-2027-01-10',
      'eod-2027-01-10',
      'task-water-2027-01-11',
      'task-reading-2027-01-11',
      'eod-2027-01-11',
      'task-water-2027-01-12',
      'task-reading-2027-01-12',
      'eod-2027-01-12',
    ]);
    expect(plan[2]?.date).toEqual(new Date(2027, 0, 10, 22, 30));
    expect(plan[2]?.body).toBe('2 left before 12:00 AM');
    expect(plan[5]?.body).toBe('Ends at 12:00 AM');
  });

  it('skips reminders already in the past', () => {
    expect(ids({ ...base, now: new Date(2027, 0, 10, 21, 30) })[0]).toBe('eod-2027-01-10');
  });

  it("skips today's reminders for finished tasks and a finished day", () => {
    const plan = ids({ ...base, todayDone: { water: true, reading: true }, todayRemaining: 0 });
    expect(plan.filter((id) => id.endsWith('2027-01-10'))).toEqual([]);
    expect(plan).toContain('task-water-2027-01-11');
  });

  it('follows a 03:00 day end: warnings land after midnight, early times on the next date', () => {
    const plan = planReminders({
      ...base,
      dayEndMinutes: 180,
      taskReminders: [{ taskId: 'reading', time: '01:00', enabled: true }],
      endOfDay: { enabled: true, leadMinutes: 60 },
      horizonDays: 1,
    });
    expect(plan.map((r) => [r.id, r.date])).toEqual([
      ['task-reading-2027-01-10', new Date(2027, 0, 11, 1, 0)],
      ['eod-2027-01-10', new Date(2027, 0, 11, 2, 0)],
    ]);
  });

  it('follows a 22:00 day end: 23:00 belongs to the next logical day', () => {
    expect(civilForLogicalTime('2027-01-11', 23 * 60, -120)).toEqual({
      year: 2027,
      month: 1,
      day: 10,
      hour: 23,
      minute: 0,
    });
    const plan = planReminders({
      ...base,
      dayEndMinutes: -120,
      endOfDay: { enabled: true, leadMinutes: 30 },
      taskReminders: [],
      horizonDays: 1,
    });
    expect(plan[0]?.date).toEqual(new Date(2027, 0, 10, 21, 30));
  });

  it('keeps reminders inside the attempt window', () => {
    expect(
      ids({ ...base, lastDayKey: '2027-01-10' }).every((id) => id.endsWith('2027-01-10')),
    ).toBe(true);
    const scheduled = ids({ ...base, firstDayKey: '2027-01-12' });
    expect(scheduled.every((id) => id.endsWith('2027-01-12'))).toBe(true);
  });

  it('respects the pending cap, keeping the soonest', () => {
    const plan = ids({ ...base, maxPending: 4 });
    expect(plan).toEqual([
      'task-water-2027-01-10',
      'task-reading-2027-01-10',
      'eod-2027-01-10',
      'task-water-2027-01-11',
    ]);
  });

  it('ignores disabled reminders, unknown tasks and bad times', () => {
    const plan = ids({
      ...base,
      endOfDay: { enabled: false, leadMinutes: 0 },
      taskReminders: [
        { taskId: 'water', time: '09:00', enabled: false },
        { taskId: 'ghost', time: '09:00', enabled: true },
        { taskId: 'reading', time: '25:00', enabled: true },
      ],
    });
    expect(plan).toEqual([]);
    expect(parseTime('7:05')).toBe(425);
    expect(parseTime('24:00')).toBeNull();
  });

  it('fires at the right wall-clock time across a DST change', () => {
    const plan = planReminders({
      ...base,
      now: new Date(2027, 2, 13, 8, 0),
      todayKey: '2027-03-13',
      taskReminders: [{ taskId: 'water', time: '09:00', enabled: true }],
      endOfDay: { enabled: false, leadMinutes: 0 },
      horizonDays: 2,
    });
    expect(plan.map((r) => r.date.getHours())).toEqual([9, 9]);
  });
});

describe('grouped reminders', () => {
  const input: ReminderPlanInput = {
    ...base,
    taskReminders: [],
    endOfDay: { enabled: false, leadMinutes: 0 },
    groupedReminders: [
      {
        times: ['09:30', '10:30'],
        title: 'Water',
        body: 'Take a sip.',
        taskIds: ['water'],
      },
      {
        times: ['09:30'],
        title: 'Exercise',
        body: 'Make time to move.',
        todayBody: 'Go outside.',
        taskIds: ['outdoor', 'indoor'],
      },
    ],
    combinedTitle: 'Your checklist',
    horizonDays: 2,
  };

  it('combines the same minute and keeps separate alerts for separate times', () => {
    const plan = planReminders(input);
    expect(plan).toHaveLength(4);
    expect(plan[0]).toMatchObject({
      title: 'Your checklist',
      body: 'Take a sip.\nGo outside.',
      date: new Date(2027, 0, 10, 9, 30),
    });
    expect(plan[2]?.body).toBe('Take a sip.\nMake time to move.');
    expect(new Set(plan.map((entry) => entry.id)).size).toBe(plan.length);
  });

  it('skips completed categories today and keeps exercise when one workout remains', () => {
    const plan = planReminders({ ...input, todayDone: { water: true, indoor: true } });
    expect(plan[0]?.body).toBe('Go outside.');
    expect(plan[1]?.data.dayKey).toBe('2027-01-11');
    const complete = planReminders({
      ...input,
      todayDone: { water: true, indoor: true, outdoor: true },
    });
    expect(complete.every((reminder) => reminder.data.dayKey === '2027-01-11')).toBe(true);
  });

  it('skips general reviews on a complete day and caps the queue', () => {
    const plan = planReminders({
      ...input,
      todayRemaining: 0,
      groupedReminders: [
        {
          times: ['09:00', '14:00', '19:00'],
          title: 'Review',
          body: 'Check your list.',
        },
      ],
      maxPending: 1,
    });
    expect(plan.map((entry) => entry.date)).toEqual([new Date(2027, 0, 11, 9)]);
  });
});
