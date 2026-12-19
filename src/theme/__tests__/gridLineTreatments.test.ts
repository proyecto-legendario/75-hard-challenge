import type { GridShareDesignId, GridShareSet } from '@/components/GridShareDesign';

import { gridLineTreatment } from '../gridLineTreatments';

const coreSets = ['original', 'abstract', 'sketch'] as const;
const coreDesigns = ['classic', 'recap', 'overlayWhite', 'overlayBlack'] as const;
const variants: [GridShareSet, GridShareDesignId][] = [
  ...coreSets.flatMap((set) =>
    coreDesigns.map((design): [GridShareSet, GridShareDesignId] => [set, design]),
  ),
  ['doomed', 'classic'],
  ['editorial', 'classic'],
  ['impacto', 'classic'],
  ['nocturno', 'classic'],
];

test.each(variants)('%s %s has safe line parameters in both appearances', (set, design) => {
  for (const isDark of [false, true]) {
    const lines = gridLineTreatment(set, design, isDark);
    expect(lines.anchorX).toBeGreaterThan(0);
    expect(lines.anchorX).toBeLessThan(1);
    expect(lines.anchorY).toBeGreaterThan(0);
    expect(lines.anchorY).toBeLessThan(1);
    expect(lines.strokeWidth).toBeGreaterThan(0);
    expect(lines.spacing).toBeGreaterThan(lines.strokeWidth);
    expect(lines.ink).toMatch(/^#[0-9a-f]{6}$/i);
    expect(lines.opacity).toBeGreaterThan(0);
    expect(lines.opacity).toBeLessThan(1);
    expect(lines.maskCenter).toBe(true);
  }
});

test.each(coreSets)('%s moves Recap lines and softens both overlay inks', (set) => {
  const classic = gridLineTreatment(set, 'classic', false);
  const recap = gridLineTreatment(set, 'recap', false);
  expect(recap.anchorY).toBeGreaterThan(classic.anchorY);
  for (const [design, ink] of [
    ['overlayWhite', '#FFFFFF'],
    ['overlayBlack', '#000000'],
  ] as const) {
    const overlay = gridLineTreatment(set, design, false);
    expect(overlay.ink).toBe(ink);
    expect(overlay.opacity).toBeLessThan(classic.opacity);
    expect(overlay.strokeWidth).toBe(classic.strokeWidth);
    expect(overlay.sketch).toBe(set === 'sketch' ? true : undefined);
  }
});
