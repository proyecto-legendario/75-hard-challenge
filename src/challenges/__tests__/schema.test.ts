import { evaluateAttemptOnDay } from '@/engine/evaluate';

import { findDifficulty, parseChallengeDefinition, serializeChallenge } from '../schema';
import { BUILTIN_TEMPLATES } from '../templates';

const valid = {
  schemaVersion: 1,
  id: 'abc',
  name: 'Cold showers',
  durationDays: 30,
  tasks: [
    { id: 'shower', type: 'checkbox', title: 'Cold shower' },
    { id: 'steps', type: 'counter', title: 'Steps', target: 10000, step: 1000 },
    { id: 'meditate', type: 'timer', title: 'Meditate', target: 10 },
    { id: 'journal', type: 'note', title: 'Journal', optional: true },
    { id: 'pic', type: 'photo', title: 'Photo' },
  ],
  difficulties: [
    { id: 'only', name: 'Mine', passRatio: 1, allowedMisses: 2, onMiss: { type: 'restart' } },
  ],
  defaultDifficultyId: 'only',
};

describe('parseChallengeDefinition', () => {
  it('accepts a valid custom definition and drops unknown fields', () => {
    const r = parseChallengeDefinition({ ...valid, extra: true });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.definition).not.toHaveProperty('extra');
      expect(r.definition.tasks).toHaveLength(5);
    }
  });

  it('round-trips through export', () => {
    const r = parseChallengeDefinition(valid);
    if (!r.ok) throw new Error('expected ok');
    const again = parseChallengeDefinition(JSON.parse(serializeChallenge(r.definition)));
    expect(again).toEqual(r);
  });

  it('rejects files from a newer app version with a specific error', () => {
    expect(parseChallengeDefinition({ ...valid, schemaVersion: 2 })).toEqual({
      ok: false,
      errors: [{ code: 'newer-version', path: 'schemaVersion' }],
    });
  });

  it('rejects garbage', () => {
    expect(parseChallengeDefinition(null).ok).toBe(false);
    expect(parseChallengeDefinition([]).ok).toBe(false);
    expect(parseChallengeDefinition({ ...valid, schemaVersion: '1' }).ok).toBe(false);
  });

  it.each([
    ['empty name', { name: '  ' }, 'bad-name'],
    ['zero duration', { durationDays: 0 }, 'bad-duration'],
    ['fractional duration', { durationDays: 7.5 }, 'bad-duration'],
    ['no tasks', { tasks: [] }, 'no-tasks'],
    ['counter without target', { tasks: [{ id: 'x', type: 'counter', title: 'x' }] }, 'bad-task'],
    ['unknown type', { tasks: [{ id: 'x', type: 'video', title: 'x' }] }, 'bad-task'],
    [
      'duplicate ids',
      {
        tasks: [
          { id: 'x', type: 'checkbox', title: 'x' },
          { id: 'x', type: 'checkbox', title: 'y' },
        ],
      },
      'duplicate-task-id',
    ],
    [
      'health binding on a counter',
      {
        tasks: [
          {
            id: 'x',
            type: 'counter',
            title: 'x',
            target: 2,
            health: { kind: 'workout', minMinutes: 45 },
          },
        ],
      },
      'bad-task',
    ],
    [
      'pass ratio over 1',
      { difficulties: [{ ...valid.difficulties[0], passRatio: 1.5 }] },
      'bad-difficulty',
    ],
    [
      'rollback longer than the challenge',
      { difficulties: [{ ...valid.difficulties[0], onMiss: { type: 'rollback', days: 31 } }] },
      'bad-difficulty',
    ],
    ['missing default difficulty', { defaultDifficultyId: 'nope' }, 'bad-default-difficulty'],
    [
      'non-boolean logMaterial',
      { tasks: [{ id: 'x', type: 'checkbox', title: 'x', logMaterial: 'yes' }] },
      'bad-task',
    ],
  ])('rejects %s', (_label, patch, code) => {
    const r = parseChallengeDefinition({ ...valid, ...patch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => e.code)).toContain(code);
  });

  it('accepts localized text maps and rejects malformed ones', () => {
    expect(parseChallengeDefinition({ ...valid, name: { en: 'A', es: 'B' } }).ok).toBe(true);
    expect(parseChallengeDefinition({ ...valid, name: { english: 'A' } }).ok).toBe(false);
    expect(parseChallengeDefinition({ ...valid, name: {} }).ok).toBe(false);
  });

  it('preserves logMaterial on tasks and round-trips through export', () => {
    const withLog = {
      ...valid,
      tasks: [{ id: 'read', type: 'counter', title: 'Read', target: 10, logMaterial: true }],
    };
    const r = parseChallengeDefinition(withLog);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.definition.tasks[0]?.logMaterial).toBe(true);
    const again = parseChallengeDefinition(JSON.parse(serializeChallenge(r.definition)));
    expect(again).toEqual(r);
  });
});

describe('built-in templates', () => {
  it('ships 75 Hard, 75 Medium and 75 Soft as valid data', () => {
    expect(BUILTIN_TEMPLATES).toHaveLength(3);
    for (const t of BUILTIN_TEMPLATES) {
      expect(t.durationDays).toBe(75);
      expect(t.difficulties.map((d) => d.id)).toEqual(['hard', 'medium', 'soft']);
    }
  });

  it('runs on the same engine as custom challenges', () => {
    for (const t of BUILTIN_TEMPLATES) {
      const r = evaluateAttemptOnDay({
        definition: t,
        rules: findDifficulty(t, t.defaultDifficultyId),
        startDayKey: '2027-01-01',
        logs: [],
        todayKey: '2027-01-01',
      });
      expect(r.status).toBe('active');
      expect(r.timeline).toHaveLength(75);
    }
  });

  it('enforces the full 75 Hard rule set', () => {
    const hard = BUILTIN_TEMPLATES[0]!;
    expect(hard.tasks.map((t) => t.id)).toEqual([
      'diet',
      'workout-outdoor',
      'workout-2',
      'water',
      'reading',
      'photo',
    ]);
    expect(hard.tasks.every((t) => !t.optional)).toBe(true);
    expect(findDifficulty(hard, 'hard')).toMatchObject({
      passRatio: 1,
      allowedMisses: 0,
      onMiss: { type: 'restart' },
    });
  });

  it('falls back to the default difficulty', () => {
    expect(findDifficulty(BUILTIN_TEMPLATES[1]!, 'missing').id).toBe('medium');
  });

  it('enables logMaterial on the reading task of all built-in templates', () => {
    for (const t of BUILTIN_TEMPLATES) {
      const reading = t.tasks.find((task) => task.id === 'reading');
      expect(reading?.logMaterial).toBe(true);
    }
  });
});
