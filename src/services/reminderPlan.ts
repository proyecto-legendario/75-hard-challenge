import {
  addDays,
  civilToDeviceDate,
  clampDayEnd,
  compareDayKeys,
  parseDayKey,
  toDayKey,
  type CivilDateTime,
  type DayKey,
} from '@/engine/dayKey';

/**
 * Pure reminder planning. Local notifications are scheduled as one-off dates
 * for the next few logical days, so the plan can skip what is already done
 * today and always follows the custom day end.
 */

export interface PlannedReminder {
  id: string;
  date: Date;
  title: string;
  body: string;
  data: { kind: 'task' | 'end_of_day'; dayKey: DayKey; taskId?: string };
}

export interface ReminderPlanInput {
  now: Date;
  dayEndMinutes: number;
  todayKey: DayKey;
  /** Logical days the attempt covers; reminders outside them are skipped. */
  firstDayKey: DayKey;
  lastDayKey: DayKey;
  /** Reminder targets; `body` overrides the generic task copy (e.g. the daily check-in). */
  tasks: readonly { id: string; title: string; body?: string }[];
  /** Today's per-task completion. */
  todayDone: Readonly<Record<string, boolean>>;
  todayRemaining: number;
  taskReminders: readonly { taskId: string; time: string; enabled: boolean }[];
  groupedReminders?: readonly {
    times: readonly string[];
    title: string;
    body: string;
    todayBody?: string;
    taskIds?: readonly string[];
  }[];
  combinedTitle?: string;
  endOfDay: { enabled: boolean; leadMinutes: number };
  horizonDays: number;
  maxPending: number;
  text: {
    taskTitle: (taskTitle: string) => string;
    taskBody: (taskTitle: string) => string;
    endOfDayTitle: string;
    endOfDayBodyToday: (remaining: number, endsAt: string) => string;
    endOfDayBodyFuture: (endsAt: string) => string;
  };
  /** Formats the day-end clock time for copy. */
  formatDayEnd: string;
  /** Converts civil time to an instant; device-local by default. */
  toInstant?: (c: CivilDateTime) => Date;
}

/** Parses `HH:MM` into minutes from midnight, or null. */
export function parseTime(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function formatTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * Civil time at which wall-clock `minuteOfDay` occurs within logical day
 * `key`. With a 03:00 day end, 01:00 belongs to the next calendar date.
 */
export function civilForLogicalTime(
  key: DayKey,
  minuteOfDay: number,
  dayEndMinutes: number,
): CivilDateTime {
  const dayEnd = clampDayEnd(dayEndMinutes);
  const sinceStart = (((minuteOfDay - dayEnd) % 1440) + 1440) % 1440;
  return civilAtOffset(key, dayEnd + sinceStart);
}

/** Civil time `minutes` after midnight starting calendar date `key` (may overflow days). */
function civilAtOffset(key: DayKey, minutes: number): CivilDateTime {
  const { year, month, day } = parseDayKey(key);
  const dayOffset = Math.floor(minutes / 1440);
  const minuteOfDay = minutes - dayOffset * 1440;
  const date = parseDayKey(toDayKey(year, month, day + dayOffset));
  return { ...date, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 };
}

export function planReminders(input: ReminderPlanInput): PlannedReminder[] {
  const toInstant = input.toInstant ?? civilToDeviceDate;
  const nowMs = input.now.getTime();
  const out: PlannedReminder[] = [];
  const targets = new Map(input.tasks.map((t) => [t.id, t]));
  const dayEnd = clampDayEnd(input.dayEndMinutes);

  for (let d = 0; d < input.horizonDays; d += 1) {
    const key = addDays(input.todayKey, d);
    if (compareDayKeys(key, input.firstDayKey) < 0) continue;
    if (compareDayKeys(key, input.lastDayKey) > 0) break;
    const isToday = d === 0;

    for (const r of input.taskReminders) {
      if (!r.enabled) continue;
      const target = targets.get(r.taskId);
      const minute = parseTime(r.time);
      if (target === undefined || minute === null) continue;
      if (isToday && input.todayDone[r.taskId]) continue;
      const date = toInstant(civilForLogicalTime(key, minute, dayEnd));
      if (date.getTime() <= nowMs) continue;
      out.push({
        id: `task-${r.taskId}-${key}`,
        date,
        title: input.text.taskTitle(target.title),
        body: target.body ?? input.text.taskBody(target.title),
        data: { kind: 'task', dayKey: key, taskId: r.taskId },
      });
    }

    const grouped = new Map<number, { titles: string[]; bodies: string[]; date: Date }>();
    for (const reminder of input.groupedReminders ?? []) {
      if (
        isToday &&
        (reminder.taskIds
          ? reminder.taskIds.every((id) => input.todayDone[id])
          : input.todayRemaining === 0)
      )
        continue;
      for (const time of reminder.times) {
        const minute = parseTime(time);
        if (minute === null) continue;
        const date = toInstant(civilForLogicalTime(key, minute, dayEnd));
        if (date.getTime() <= nowMs) continue;
        const slot = grouped.get(date.getTime()) ?? { titles: [], bodies: [], date };
        const body = (isToday ? reminder.todayBody : undefined) ?? reminder.body;
        if (!slot.bodies.includes(body)) {
          slot.titles.push(reminder.title);
          slot.bodies.push(body);
        }
        grouped.set(date.getTime(), slot);
      }
    }
    for (const [instant, slot] of grouped) {
      out.push({
        id: `grouped-${key}-${instant}`,
        date: slot.date,
        title: slot.titles.length > 1 ? (input.combinedTitle ?? slot.titles[0]!) : slot.titles[0]!,
        body: slot.bodies.join('\n'),
        data: { kind: 'task', dayKey: key },
      });
    }

    if (input.endOfDay.enabled && !(isToday && input.todayRemaining === 0)) {
      const lead = Math.min(Math.max(0, Math.round(input.endOfDay.leadMinutes)), 12 * 60);
      const date = toInstant(civilAtOffset(key, 1440 + dayEnd - lead));
      if (date.getTime() > nowMs) {
        out.push({
          id: `eod-${key}`,
          date,
          title: input.text.endOfDayTitle,
          body: isToday
            ? input.text.endOfDayBodyToday(input.todayRemaining, input.formatDayEnd)
            : input.text.endOfDayBodyFuture(input.formatDayEnd),
          data: { kind: 'end_of_day', dayKey: key },
        });
      }
    }
  }

  // Soonest first; end-of-day warnings win ties so they survive the cap.
  out.sort(
    (a, b) =>
      a.date.getTime() - b.date.getTime() ||
      (a.data.kind === 'end_of_day' ? -1 : 0) - (b.data.kind === 'end_of_day' ? -1 : 0),
  );
  return out.slice(0, Math.max(0, input.maxPending));
}
