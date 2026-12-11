import { DEFAULT_TEMPLATE_ID } from '@/challenges/templates';
import type { AttemptRecord, MaterialRecord, TaskLogRecord } from '@/data/repositories';
import { compareDayKeys, type DayKey } from '@/engine/dayKey';
import type { AttemptEvaluation, TaskDefinition } from '@/engine/types';

import { topGenres, type GenreCount } from './readingLog';

const LITERS_PER_US_FLUID_OUNCE = 0.0295735295625;
const WATER_TASK_IDS = new Set(['water', 'agua', 'hydration', 'hidratacion']);

function litersPerCounterUnit(task: TaskDefinition, definitionId: string): number | null {
  if (task.type !== 'counter' || !WATER_TASK_IDS.has(task.id)) return null;
  // The Hard template's translated display label rounds 16 US fl oz to 0.5 L.
  if (task.id === 'water' && definitionId === DEFAULT_TEMPLATE_ID) {
    return 16 * LITERS_PER_US_FLUID_OUNCE;
  }

  const unit = typeof task.unit === 'string' ? task.unit : (task.unit?.en ?? task.unit?.es);
  const match = unit
    ?.trim()
    .toLowerCase()
    .match(/^(?:[×x]\s*)?(?:(\d+(?:[.,]\d+)?)\s*)?(ml|l|fl\.?\s*oz\.?)$/);
  if (!match) return null;
  const multiplier = Number(match[1]?.replace(',', '.') ?? '1');
  if (multiplier <= 0 || !Number.isFinite(multiplier)) return null;
  if (match[2] === 'ml') return multiplier / 1000;
  if (match[2] === 'l') return multiplier;
  return multiplier * LITERS_PER_US_FLUID_OUNCE;
}

export interface AttemptInsights {
  averageWaterLiters: number | null;
  waterLoggedDays: number;
  totalPages: number | null;
  topGenres: GenreCount[];
}

/** Inputs are active records from the repositories. Only evaluated days count. */
export function calculateAttemptInsights(
  attempt: AttemptRecord,
  evaluation: AttemptEvaluation,
  logs: readonly TaskLogRecord[],
  materials: readonly MaterialRecord[],
): AttemptInsights {
  const waterUnits = new Map<string, number>();
  for (const task of attempt.definition.tasks) {
    const liters = litersPerCounterUnit(task, attempt.definition.id);
    if (liters !== null) waterUnits.set(task.id, liters);
  }

  const evaluatedDays = new Set(evaluation.days.map((day) => day.dayKey));
  const includes = (record: { attemptId: string; dayKey: DayKey }) =>
    record.attemptId === attempt.id &&
    evaluatedDays.has(record.dayKey) &&
    (!attempt.endedDayKey || compareDayKeys(record.dayKey, attempt.endedDayKey) <= 0);

  const daysWithWater = new Set<DayKey>();
  let liters = 0;
  for (const log of logs) {
    const unit = waterUnits.get(log.taskId);
    if (unit === undefined || !includes(log) || !Number.isFinite(log.value) || log.value < 0) {
      continue;
    }
    liters += log.value * unit;
    daysWithWater.add(log.dayKey);
  }

  const reading = materials.filter(includes);
  let pages: number | null = null;
  for (const entry of reading) {
    if (entry.pages !== null) pages = (pages ?? 0) + entry.pages;
  }

  return {
    averageWaterLiters: daysWithWater.size > 0 ? liters / daysWithWater.size : null,
    waterLoggedDays: daysWithWater.size,
    totalPages: pages,
    topGenres: topGenres(reading),
  };
}
