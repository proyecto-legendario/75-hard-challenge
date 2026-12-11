import { fitHeatmapCellSize, fitShareGrid } from '../shareGridLayout';

describe('share grid layout', () => {
  it('fits 75 cells in the available height, including reduced space for genres', () => {
    const withGenres = fitHeatmapCellSize(140, 75, 10, 4);
    const withoutGenres = fitHeatmapCellSize(200, 75, 10, 4);
    expect(8 * withGenres + 7 * 4).toBeLessThanOrEqual(140);
    expect(8 * withoutGenres + 7 * 4).toBeLessThanOrEqual(200);
    expect(withGenres).toBeLessThan(withoutGenres);
  });

  it.each([
    { columns: 18, height: 140, gap: 4, preferredSize: 24 },
    { columns: 22, height: 112, gap: 2, preferredSize: 12 },
  ])(
    'fits a 365-day challenge using $columns columns',
    ({ columns, height, gap, preferredSize }) => {
      const width = 312;
      const days = 365;
      const layout = fitShareGrid(width, height, days, columns, gap, preferredSize);
      const rows = Math.ceil(days / layout.columns);
      expect(layout.cellSize).toBeGreaterThanOrEqual(4);
      expect(
        layout.columns * layout.cellSize + (layout.columns - 1) * layout.gap,
      ).toBeLessThanOrEqual(width);
      expect(rows * layout.cellSize + (rows - 1) * layout.gap).toBeLessThanOrEqual(height);
    },
  );

  it('keeps cells visible in a narrow preview', () => {
    expect(fitHeatmapCellSize(24, 75, 10, 4)).toBe(8);
  });
});
