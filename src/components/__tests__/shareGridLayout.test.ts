import { fitHeatmapCellSize } from '../shareGridLayout';

describe('share grid layout', () => {
  it('fits 75 cells in the available height, including reduced space for genres', () => {
    const withGenres = fitHeatmapCellSize(140, 75, 10, 4);
    const withoutGenres = fitHeatmapCellSize(200, 75, 10, 4);
    expect(8 * withGenres + 7 * 4).toBeLessThanOrEqual(140);
    expect(8 * withoutGenres + 7 * 4).toBeLessThanOrEqual(200);
    expect(withGenres).toBeLessThan(withoutGenres);
  });

  it('keeps cells visible in a narrow preview', () => {
    expect(fitHeatmapCellSize(24, 75, 10, 4)).toBe(8);
  });
});
