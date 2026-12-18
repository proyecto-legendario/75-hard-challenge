import type { DayStatus } from '@/engine/types';

/** Pick fixed heatmap cells that fit the measured vertical space. */
export function fitHeatmapCellSize(
  availableHeight: number,
  cellCount: number,
  columns: number,
  gap: number,
  minimum = 8,
): number {
  const rows = Math.max(1, Math.ceil(cellCount / columns));
  return Math.max(minimum, Math.floor((availableHeight - gap * (rows - 1)) / rows));
}

/** Fit every day within both dimensions of a portrait card's grid area. */
export function fitShareGrid(
  width: number,
  height: number,
  days: number,
  preferredColumns: number,
  preferredGap: number,
  preferredCellSize: number,
): { columns: number; gap: number; cellSize: number } {
  const columns = Math.max(1, Math.min(days, preferredColumns));
  const rows = Math.max(1, Math.ceil(days / columns));
  const gap = Math.max(
    0,
    Math.min(preferredGap, Math.floor(width / columns / 3), Math.floor(height / rows / 3)),
  );
  const cellSize = Math.max(
    1,
    Math.min(
      preferredCellSize,
      Math.floor((width - (columns - 1) * gap) / columns),
      fitHeatmapCellSize(height, days, columns, gap, 1),
    ),
  );
  return { columns, gap, cellSize };
}

export function posterCellMarks(status: DayStatus, todayHasActivity: boolean) {
  return {
    full: status === 'complete',
    half: status === 'partial' || (status === 'today' && todayHasActivity),
    cross: status === 'missed',
    dot: status === 'today',
  };
}
