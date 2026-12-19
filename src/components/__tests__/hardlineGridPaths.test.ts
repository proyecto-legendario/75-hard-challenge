import type { GridLineTreatment } from '@/theme/gridLineTreatments';

import { hardlineGridPaths } from '../HardlineGridLines';

const treatment: GridLineTreatment = {
  anchorX: 0.33,
  anchorY: 0.42,
  strokeWidth: 3,
  spacing: 8,
  ink: 'black',
  opacity: 0.5,
};

test.each([240, 640])(
  'builds six evenly spaced arcs with finite coordinates at height %d',
  (height) => {
    const paths = hardlineGridPaths(360, height, treatment);

    expect(paths).toHaveLength(6);
    expect(paths.map(({ d }) => Number(d.match(/ A ([\d.]+)/)?.[1]))).toEqual([
      20, 28, 36, 44, 52, 60,
    ]);
    expect(paths.every(({ d }) => !/Infinity|NaN/.test(d))).toBe(true);
  },
);

test('keeps Sketch strokes repeatable with varied weights', () => {
  const sketch = { ...treatment, sketch: true };
  const paths = hardlineGridPaths(320, 480, sketch);
  expect(hardlineGridPaths(320, 480, sketch)).toEqual(paths);
  expect(new Set(paths.map(({ strokeWidth }) => strokeWidth)).size).toBe(6);
});
