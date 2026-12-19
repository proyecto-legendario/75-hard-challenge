import { contrastRatio } from '../contrast';
import { sharePosters } from '../sharePosters';

test.each(['track', 'echo', 'fold'] as const)('%s keeps grid marks and headings legible', (set) => {
  const { ink, accent, paper } = sharePosters[set];
  expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(accent, paper)).toBeGreaterThanOrEqual(4.5);
});
