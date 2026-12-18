import type { MaterialRecord } from '@/data/repositories';
import { addDays, compareDayKeys, type DayKey } from '@/engine/dayKey';
import type { AttemptEvaluation } from '@/engine/types';

export const READING_LIMITS = {
  maxNameLength: 120,
  maxUrlLength: 2048,
  maxGenreLength: 40,
  maxMaterialsPerTaskDay: 20,
  topGenresLimit: 3,
  maxPagesLength: 4,
} as const;

export type UrlResult = { ok: true; url: string | null } | { ok: false };

const HAS_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
const HTTP_URL_RE =
  /^https?:\/\/([a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+|localhost)(:\d{1,5})?(\/[^\s]*)?$/i;

/** Validates and normalizes a web link using a regex (Hermes-safe). */
export function normalizeMaterialUrl(raw: string): UrlResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: null };
  const candidate = HAS_SCHEME_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (candidate.length > READING_LIMITS.maxUrlLength) return { ok: false };
  if (!HTTP_URL_RE.test(candidate)) return { ok: false };
  return { ok: true, url: candidate };
}

/** Trims, collapses whitespace, and caps genre length. */
export function normalizeGenre(raw: string): string | null {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed) return null;
  return collapsed.slice(0, READING_LIMITS.maxGenreLength);
}

function genreKey(genre: string): string {
  return genre.trim().replace(/\s+/g, ' ').toLowerCase();
}

export interface GenreCount {
  genre: string;
  count: number;
}

/** Returns top genres ranked by count, ties broken alphabetically. */
export function topGenres(
  materials: readonly MaterialRecord[],
  limit: number = READING_LIMITS.topGenresLimit,
): GenreCount[] {
  if (limit <= 0) return [];
  const counts = new Map<string, GenreCount>();
  for (const m of materials) {
    const label = m.genre ? normalizeGenre(m.genre) : null;
    if (!label) continue;
    const key = genreKey(label);
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { genre: label, count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.genre.localeCompare(b.genre, undefined, { sensitivity: 'base' });
    })
    .slice(0, limit);
}

/** Strips every non-digit and caps the result length. */
export function parsePagesInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, READING_LIMITS.maxPagesLength);
}

/** Applies a material's pages delta to a counter value, clamped at 0. */
export function counterValueAfterMaterial(
  currentValue: number,
  oldPages: number | null,
  newPages: number | null,
): number {
  let value = currentValue;
  if (oldPages !== null) value -= oldPages;
  if (newPages !== null) value += newPages;
  return Math.max(0, value);
}

/** Returns unique normalized genres for autocomplete chips. */
export function uniqueGenres(materials: readonly MaterialRecord[]): string[] {
  const seen = new Map<string, string>();
  for (const m of materials) {
    const label = m.genre ? normalizeGenre(m.genre) : null;
    if (!label) continue;
    const key = genreKey(label);
    if (!seen.has(key)) seen.set(key, label);
  }
  return Array.from(seen.values());
}

/** Returns the inclusive day-key bounds of an evaluation. */
export function evaluationDayWindow(evaluation: AttemptEvaluation): {
  startDayKey: DayKey;
  endDayKey: DayKey;
} {
  const startDayKey = evaluation.startDayKey;
  const endDayKey = addDays(startDayKey, Math.max(0, evaluation.durationDays - 1));
  return { startDayKey, endDayKey };
}

/** Filters materials belonging to an evaluation's attempt and day window. */
export function materialsInEvaluationWindow(
  materials: readonly MaterialRecord[],
  attemptId: string,
  evaluation: AttemptEvaluation,
): MaterialRecord[] {
  const { startDayKey, endDayKey } = evaluationDayWindow(evaluation);
  return materials.filter(
    (m) =>
      m.attemptId === attemptId &&
      compareDayKeys(m.dayKey, startDayKey) >= 0 &&
      compareDayKeys(m.dayKey, endDayKey) <= 0,
  );
}
