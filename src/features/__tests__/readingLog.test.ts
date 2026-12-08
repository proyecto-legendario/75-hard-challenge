import type { MaterialRecord } from '@/data/repositories';
import { evaluateAttemptOnDay } from '@/engine/evaluate';
import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import { findDifficulty } from '@/challenges/schema';

import {
  evaluationDayWindow,
  materialsInEvaluationWindow,
  normalizeGenre,
  normalizeMaterialUrl,
  READING_LIMITS,
  topGenres,
  uniqueGenres,
} from '../readingLog';

function makeMaterial(overrides: Partial<MaterialRecord> = {}): MaterialRecord {
  return {
    id: 'm1',
    createdAt: 1,
    updatedAt: 1,
    attemptId: 'a1',
    dayKey: '2027-01-01',
    taskId: 'reading',
    name: 'Book',
    url: null,
    pages: null,
    genre: null,
    summary: null,
    ...overrides,
  };
}

describe('normalizeMaterialUrl', () => {
  it('returns null for empty or whitespace input', () => {
    expect(normalizeMaterialUrl('')).toEqual({ ok: true, url: null });
    expect(normalizeMaterialUrl('   ')).toEqual({ ok: true, url: null });
  });

  it('prepends https:// to bare domains', () => {
    expect(normalizeMaterialUrl('example.com/article')).toEqual({
      ok: true,
      url: 'https://example.com/article',
    });
    expect(normalizeMaterialUrl('  docs.expo.dev  ')).toEqual({
      ok: true,
      url: 'https://docs.expo.dev',
    });
  });

  it('accepts http and https urls', () => {
    expect(normalizeMaterialUrl('http://localhost:3000/test')).toEqual({
      ok: true,
      url: 'http://localhost:3000/test',
    });
    expect(normalizeMaterialUrl('https://jamesclear.com/atomic-habits')).toEqual({
      ok: true,
      url: 'https://jamesclear.com/atomic-habits',
    });
  });

  it('rejects non-http schemes, invalid hosts, and oversized urls', () => {
    expect(normalizeMaterialUrl('ftp://example.com')).toEqual({ ok: false });
    expect(normalizeMaterialUrl('javascript:alert(1)')).toEqual({ ok: false });
    expect(normalizeMaterialUrl('not a link')).toEqual({ ok: false });
    expect(normalizeMaterialUrl('singleword')).toEqual({ ok: false });
    const longUrl = `https://example.com/${'a'.repeat(READING_LIMITS.maxUrlLength)}`;
    expect(normalizeMaterialUrl(longUrl)).toEqual({ ok: false });
  });
});

describe('normalizeGenre', () => {
  it('trims, collapses spacing, and caps at maxGenreLength', () => {
    expect(normalizeGenre('   ')).toBeNull();
    expect(normalizeGenre('  Sci   Fi  ')).toBe('Sci Fi');
    expect(normalizeGenre('x'.repeat(60))).toHaveLength(READING_LIMITS.maxGenreLength);
  });
});

describe('topGenres', () => {
  it('ranks genres by count, folds case and spacing, and breaks ties alphabetically', () => {
    const items = [
      makeMaterial({ id: '1', genre: 'Philosophy' }),
      makeMaterial({ id: '2', genre: '  philosophy ' }),
      makeMaterial({ id: '3', genre: 'Science' }),
      makeMaterial({ id: '4', genre: 'science' }),
      makeMaterial({ id: '5', genre: 'Biography' }),
      makeMaterial({ id: '6', genre: 'biography' }),
      makeMaterial({ id: '7', genre: 'Fiction' }),
      makeMaterial({ id: '8', genre: null }),
    ];

    expect(topGenres(items)).toEqual([
      { genre: 'Biography', count: 2 },
      { genre: 'Philosophy', count: 2 },
      { genre: 'Science', count: 2 },
    ]);
  });

  it('respects custom limit', () => {
    const items = [makeMaterial({ id: '1', genre: 'A' }), makeMaterial({ id: '2', genre: 'B' })];
    expect(topGenres(items, 1)).toEqual([{ genre: 'A', count: 1 }]);
    expect(topGenres(items, 0)).toEqual([]);
  });
});

describe('uniqueGenres', () => {
  it('deduplicates case-insensitively while keeping first display label', () => {
    const items = [
      makeMaterial({ id: '1', genre: 'Non-fiction' }),
      makeMaterial({ id: '2', genre: 'non-fiction' }),
      makeMaterial({ id: '3', genre: 'History' }),
    ];
    expect(uniqueGenres(items)).toEqual(['Non-fiction', 'History']);
  });
});

describe('evaluationDayWindow', () => {
  it('computes inclusive start and end day keys and filters materials', () => {
    const hard = BUILTIN_TEMPLATES[0]!;
    const evaluation = evaluateAttemptOnDay({
      definition: hard,
      rules: findDifficulty(hard, 'hard'),
      startDayKey: '2027-01-01',
      logs: [],
      todayKey: '2027-01-10',
    });
    expect(evaluationDayWindow(evaluation)).toEqual({
      startDayKey: '2027-01-01',
      endDayKey: '2027-03-16',
    });

    const items = [
      makeMaterial({ id: 'in', attemptId: 'a1', dayKey: '2027-01-05' }),
      makeMaterial({ id: 'before', attemptId: 'a1', dayKey: '2026-12-31' }),
      makeMaterial({ id: 'other', attemptId: 'a2', dayKey: '2027-01-05' }),
    ];
    expect(materialsInEvaluationWindow(items, 'a1', evaluation).map((m) => m.id)).toEqual(['in']);
  });
});
