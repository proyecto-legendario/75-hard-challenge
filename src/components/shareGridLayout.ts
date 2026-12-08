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
