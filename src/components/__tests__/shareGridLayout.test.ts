import { sizes, spacing } from '@/theme/tokens';

import { fitHeatmapCellSize, fitShareGrid, posterCellMarks } from '../shareGridLayout';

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

  it.each([0, 1, 2, 3])(
    'fits a full-year grid beside reading insights and %i exercise icons',
    (iconCount) => {
      const width = sizes.shareCardWidth - 2 * (spacing.lg + spacing.xs);
      // A long challenge name, recap, metrics, four lines of genres and the footer
      // leave a smaller measured frame. All exercise counts share one row.
      const heightWithoutExercise = 112;
      const exerciseHeight = iconCount > 0 ? sizes.iconSmall + 3 * spacing.xs : 0;
      const height = heightWithoutExercise - exerciseHeight;
      const days = 365;
      const { columns, gap, cellSize } = fitShareGrid(
        width,
        height,
        days,
        22,
        spacing.xxs,
        spacing.lg,
      );
      const rows = Math.ceil(days / columns);
      expect(cellSize).toBeGreaterThanOrEqual(4);
      expect(rows * cellSize + (rows - 1) * gap + exerciseHeight).toBeLessThanOrEqual(
        heightWithoutExercise,
      );
      expect(columns * cellSize + (columns - 1) * gap).toBeLessThanOrEqual(width);
    },
  );

  it('keeps cells visible in a narrow preview', () => {
    expect(fitHeatmapCellSize(24, 75, 10, 4)).toBe(8);
  });
});

test.each([
  ['complete', false, [true, false, false, false]],
  ['partial', false, [false, true, false, false]],
  ['missed', false, [false, false, true, false]],
  ['upcoming', false, [false, false, false, false]],
  ['today', false, [false, false, false, true]],
  ['today', true, [false, true, false, true]],
] as const)('poster cell marks for %s with activity %s', (status, activity, expected) => {
  const { full, half, cross, dot } = posterCellMarks(status, activity);
  expect([full, half, cross, dot]).toEqual(expected);
});
