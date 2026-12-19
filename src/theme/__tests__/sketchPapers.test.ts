import { contrastRatio } from '../contrast';
import { sketchPapers } from '../sketchPapers';

test.each(Object.entries(sketchPapers))(
  '%s keeps handwriting and pencil marks legible',
  (_, paper) => {
    expect(contrastRatio(paper.text, paper.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(paper.accent, paper.background)).toBeGreaterThanOrEqual(4.5);
  },
);
