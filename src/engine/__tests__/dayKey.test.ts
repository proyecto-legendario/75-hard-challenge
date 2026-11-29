import {
  addDays,
  clampDayEnd,
  dayEndCivil,
  dayEndInstant,
  diffDays,
  formatDayEnd,
  isDayKey,
  logicalDayKey,
  zoneWallClock,
} from '../dayKey';

// jest.global-setup.js pins TZ=America/New_York for device-local helpers.
const NY = zoneWallClock('America/New_York');

/** Instant from an ISO string with explicit offset. */
const at = (iso: string) => new Date(iso);

describe('logicalDayKey', () => {
  it('uses the calendar date when the day ends at midnight', () => {
    expect(logicalDayKey(at('2026-12-01T23:59:00-05:00'), 0, NY)).toBe('2026-12-01');
    expect(logicalDayKey(at('2026-12-02T00:00:00-05:00'), 0, NY)).toBe('2026-12-02');
  });

  it('keeps early-morning hours on the previous day with a 03:00 day end', () => {
    expect(logicalDayKey(at('2026-12-02T01:30:00-05:00'), 180, NY)).toBe('2026-12-01');
    expect(logicalDayKey(at('2026-12-02T02:59:00-05:00'), 180, NY)).toBe('2026-12-01');
    expect(logicalDayKey(at('2026-12-02T03:00:00-05:00'), 180, NY)).toBe('2026-12-02');
  });

  it('moves late-evening hours to the next day with a 22:00 day end', () => {
    expect(logicalDayKey(at('2026-12-01T21:59:00-05:00'), -120, NY)).toBe('2026-12-01');
    expect(logicalDayKey(at('2026-12-01T22:00:00-05:00'), -120, NY)).toBe('2026-12-02');
  });

  it('crosses month and year boundaries', () => {
    expect(logicalDayKey(at('2027-01-01T02:00:00-05:00'), 180, NY)).toBe('2026-12-31');
    expect(logicalDayKey(at('2026-12-31T23:00:00-05:00'), -120, NY)).toBe('2027-01-01');
  });

  it('maps one instant to different days in different zones', () => {
    const instant = at('2026-12-01T20:00:00Z');
    expect(logicalDayKey(instant, 0, zoneWallClock('America/Los_Angeles'))).toBe('2026-12-01');
    expect(logicalDayKey(instant, 0, zoneWallClock('Asia/Tokyo'))).toBe('2026-12-02');
  });

  it('uses the device clock by default', () => {
    expect(logicalDayKey(at('2026-12-02T01:30:00-05:00'), 180)).toBe('2026-12-01');
  });

  it('clamps out-of-range day ends', () => {
    expect(clampDayEnd(9999)).toBe(360);
    expect(clampDayEnd(-9999)).toBe(-180);
    expect(clampDayEnd(Number.NaN)).toBe(0);
  });
});

describe('DST', () => {
  // US spring forward: 2026-03-08 02:00 EST → 03:00 EDT.
  it('handles a day end inside the spring-forward gap', () => {
    expect(logicalDayKey(at('2026-03-08T01:59:00-05:00'), 150, NY)).toBe('2026-03-07');
    expect(logicalDayKey(at('2026-03-08T03:00:00-04:00'), 150, NY)).toBe('2026-03-08');
    const end = dayEndInstant('2026-03-07', 150);
    // 02:30 does not exist that night; the boundary is the first real instant after it.
    expect(end.getTime()).toBeGreaterThan(at('2026-03-08T01:59:00-05:00').getTime());
    expect(end.getHours()).toBe(3);
  });

  // US fall back: 2026-11-01 02:00 EDT → 01:00 EST; 01:xx happens twice.
  it('assigns both repeated fall-back hours to the same day', () => {
    const first = at('2026-11-01T01:45:00-04:00');
    const second = at('2026-11-01T01:45:00-05:00');
    expect(logicalDayKey(first, 90, NY)).toBe('2026-11-01');
    expect(logicalDayKey(second, 90, NY)).toBe('2026-11-01');
    expect(logicalDayKey(at('2026-11-01T01:15:00-04:00'), 90, NY)).toBe('2026-10-31');
    expect(logicalDayKey(at('2026-11-01T01:15:00-05:00'), 90, NY)).toBe('2026-10-31');
  });

  it('counts calendar days, not 24-hour blocks, across DST', () => {
    expect(diffDays('2026-03-07', '2026-03-09')).toBe(2);
    expect(diffDays('2026-10-31', '2026-11-02')).toBe(2);
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
  });

  it('ends a 23-hour and a 25-hour day at the configured wall-clock time', () => {
    expect(dayEndInstant('2026-03-08', 0).getHours()).toBe(0);
    expect(dayEndInstant('2026-11-01', 0).getHours()).toBe(0);
    const spring =
      dayEndInstant('2026-03-08', 0).getTime() - dayEndInstant('2026-03-07', 0).getTime();
    const fall =
      dayEndInstant('2026-11-01', 0).getTime() - dayEndInstant('2026-10-31', 0).getTime();
    expect(spring).toBe(23 * 3600 * 1000);
    expect(fall).toBe(25 * 3600 * 1000);
  });
});

describe('civil helpers', () => {
  it('validates day keys', () => {
    expect(isDayKey('2028-02-29')).toBe(true);
    expect(isDayKey('2026-02-29')).toBe(false);
    expect(isDayKey('2026-13-01')).toBe(false);
    expect(isDayKey('2026-1-01')).toBe(false);
    expect(isDayKey(20261201)).toBe(false);
  });

  it('adds days across leap years and year ends', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(diffDays('2026-12-31', '2026-12-01')).toBe(-30);
  });

  it('computes the civil end of a logical day', () => {
    expect(dayEndCivil('2026-12-01', 0)).toEqual({
      year: 2026,
      month: 12,
      day: 2,
      hour: 0,
      minute: 0,
    });
    expect(dayEndCivil('2026-12-01', 180)).toEqual({
      year: 2026,
      month: 12,
      day: 2,
      hour: 3,
      minute: 0,
    });
    expect(dayEndCivil('2026-12-01', -120)).toEqual({
      year: 2026,
      month: 12,
      day: 1,
      hour: 22,
      minute: 0,
    });
    expect(dayEndCivil('2026-12-31', 90)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
      hour: 1,
      minute: 30,
    });
  });

  it('formats day ends', () => {
    expect(formatDayEnd(0)).toBe('00:00');
    expect(formatDayEnd(180)).toBe('03:00');
    expect(formatDayEnd(-120)).toBe('22:00');
    expect(formatDayEnd(-30)).toBe('23:30');
  });
});
