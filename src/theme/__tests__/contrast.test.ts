import { contrastRatio } from '../contrast';
import { THEME_PRESET_IDS, THEME_PRESETS } from '../presets';
import type { ColorTokens } from '../tokens';

type Pair = [keyof ColorTokens, keyof ColorTokens, number];

// Text pairs need 4.5:1 (WCAG AA body text); UI glyph pairs need 3:1.
const PAIRS: Pair[] = [
  ['text', 'background', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surfaceRaised', 4.5],
  ['textMuted', 'background', 4.5],
  ['textMuted', 'surface', 4.5],
  ['textSubtle', 'background', 4.5],
  ['textSubtle', 'surface', 4.5],
  ['onAccent', 'accent', 4.5],
  ['onSuccess', 'success', 4.5],
  ['onDanger', 'danger', 4.5],
  ['danger', 'surface', 4.5],
  ['success', 'surface', 3],
  ['accent', 'surface', 3],
  ['heatComplete', 'surface', 3],
  ['heatMissed', 'surface', 3],
];

describe.each(THEME_PRESET_IDS)('preset %s', (id) => {
  describe.each(['light', 'dark'] as const)('%s', (mode) => {
    const colors = THEME_PRESETS[id][mode];
    it.each(PAIRS)('%s on %s ≥ %d:1', (fg, bg, min) => {
      expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min);
    });
  });
});
