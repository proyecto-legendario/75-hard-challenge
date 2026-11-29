/**
 * Civil-date math for logical day keys.
 *
 * A "day key" is a calendar date string `YYYY-MM-DD`. A logical day is the
 * user's day as bounded by their custom day end: with a day end of 03:00, an
 * instant at 01:30 on the 29th still belongs to the 28th.
 *
 * All arithmetic is done on naive civil (wall-clock) values with UTC math, so
 * daylight-saving transitions never add or remove a day. Nothing in this file
 * depends on the device timezone except `deviceWallClock`, which is injected.
 */

export type DayKey = string;

export interface CivilDateTime {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/** Maps an instant to the wall-clock reading of some timezone. */
export type WallClock = (instant: Date) => CivilDateTime;

/** Day end range, in minutes relative to midnight: 21:00 (−180) through 06:00 (+360). */
export const MIN_DAY_END_MINUTES = -180;
export const MAX_DAY_END_MINUTES = 360;

const MINUTES_PER_DAY = 24 * 60;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAY_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const deviceWallClock: WallClock = (instant) => ({
  year: instant.getFullYear(),
  month: instant.getMonth() + 1,
  day: instant.getDate(),
  hour: instant.getHours(),
  minute: instant.getMinutes(),
});

/** Wall clock for an explicit IANA zone (used by tests and timezone-aware tooling). */
export function zoneWallClock(timeZone: string): WallClock {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (instant) => {
    const parts: Record<string, number> = {};
    for (const p of fmt.formatToParts(instant)) {
      if (p.type !== 'literal') parts[p.type] = Number(p.value);
    }
    return {
      year: parts.year ?? 1970,
      month: parts.month ?? 1,
      day: parts.day ?? 1,
      hour: (parts.hour ?? 0) % 24,
      minute: parts.minute ?? 0,
    };
  };
}

export function clampDayEnd(minutes: number): number {
  if (!Number.isFinite(minutes)) return 0;
  return Math.min(MAX_DAY_END_MINUTES, Math.max(MIN_DAY_END_MINUTES, Math.round(minutes)));
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

export function toDayKey(year: number, month: number, day: number): DayKey {
  // Normalise overflow (e.g. day 0, day 32) through UTC arithmetic.
  const d = new Date(Date.UTC(year, month - 1, day));
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string') return false;
  const m = DAY_KEY_RE.exec(value);
  if (!m) return false;
  return toDayKey(Number(m[1]), Number(m[2]), Number(m[3])) === value;
}

export function parseDayKey(key: DayKey): { year: number; month: number; day: number } {
  const m = DAY_KEY_RE.exec(key);
  if (!m) throw new Error(`Invalid day key: ${key}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

function dayKeyToUtcMs(key: DayKey): number {
  const { year, month, day } = parseDayKey(key);
  return Date.UTC(year, month - 1, day);
}

export function addDays(key: DayKey, days: number): DayKey {
  const { year, month, day } = parseDayKey(key);
  return toDayKey(year, month, day + days);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((dayKeyToUtcMs(b) - dayKeyToUtcMs(a)) / MS_PER_DAY);
}

export function compareDayKeys(a: DayKey, b: DayKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The logical day an instant belongs to.
 *
 * Shifts the wall-clock reading back by `dayEndMinutes` and takes the date.
 * dayEnd 0 → midnight; 180 → 03:00 (early hours count as the previous day);
 * −120 → 22:00 (late evening counts as the next day).
 */
export function logicalDayKey(
  instant: Date,
  dayEndMinutes: number,
  wallClock: WallClock = deviceWallClock,
): DayKey {
  const c = wallClock(instant);
  const minuteOfDay = c.hour * 60 + c.minute - clampDayEnd(dayEndMinutes);
  const dayOffset = Math.floor(minuteOfDay / MINUTES_PER_DAY);
  return toDayKey(c.year, c.month, c.day + dayOffset);
}

/** Civil wall-clock time at which the logical day `key` ends. */
export function dayEndCivil(key: DayKey, dayEndMinutes: number): CivilDateTime {
  const { year, month, day } = parseDayKey(key);
  const total = MINUTES_PER_DAY + clampDayEnd(dayEndMinutes);
  const dayOffset = Math.floor(total / MINUTES_PER_DAY);
  const minuteOfDay = total - dayOffset * MINUTES_PER_DAY;
  const endKey = toDayKey(year, month, day + dayOffset);
  const end = parseDayKey(endKey);
  return { ...end, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 };
}

/**
 * Device-local instant for a civil time. If the time does not exist (DST
 * spring-forward gap) JS rolls it forward, which is the right behaviour for a
 * boundary: the day ends at the first real instant at or after that time.
 */
export function civilToDeviceDate(c: CivilDateTime): Date {
  return new Date(c.year, c.month - 1, c.day, c.hour, c.minute, 0, 0);
}

/** Device-local instant at which logical day `key` ends. */
export function dayEndInstant(key: DayKey, dayEndMinutes: number): Date {
  return civilToDeviceDate(dayEndCivil(key, dayEndMinutes));
}

/** Formats minutes-from-midnight (may be negative) as HH:MM on a 24h clock. */
export function formatDayEnd(dayEndMinutes: number): string {
  const m = ((clampDayEnd(dayEndMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
