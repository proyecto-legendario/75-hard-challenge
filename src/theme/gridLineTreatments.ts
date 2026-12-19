import type { GridShareDesignId, GridShareSet } from '@/components/GridShareDesign';

import { THEME_PRESETS } from './presets';
import { sharePosters } from './sharePosters';

export type GridLineTreatment = {
  // The center of the nested arcs, as a fraction of card width and height.
  anchorX: number;
  anchorY: number;
  // Dimensions on the 360-unit reference canvas.
  strokeWidth: number;
  spacing: number;
  ink: string;
  opacity: number;
  accent?: string;
  sketch?: boolean;
  maskCenter?: boolean;
};

const { ember } = THEME_PRESETS;

const treatments = {
  original: {
    anchorX: 0.31,
    anchorY: 0.58,
    strokeWidth: 5.5,
    spacing: 11,
    ink: ember.light.accent,
    opacity: 0.34,
  },
  abstract: {
    anchorX: 0.35,
    anchorY: 0.8,
    strokeWidth: 1.3,
    spacing: 6,
    ink: ember.light.text,
    opacity: 0.42,
  },
  sketch: {
    anchorX: 0.29,
    anchorY: 0.61,
    strokeWidth: 2.2,
    spacing: 8,
    ink: ember.light.textMuted,
    opacity: 0.37,
    sketch: true,
  },
  doomed: {
    anchorX: 0.32,
    anchorY: 0.36,
    strokeWidth: 3,
    spacing: 8,
    ink: sharePosters.doomed.detail,
    opacity: 0.78,
    accent: sharePosters.doomed.accent,
  },
  editorial: {
    anchorX: 0.32,
    anchorY: 0.07,
    strokeWidth: 1.1,
    spacing: 5,
    ink: sharePosters.editorial.accent,
    opacity: 0.37,
  },
  impacto: {
    anchorX: 0.3,
    anchorY: 0.53,
    strokeWidth: 8,
    spacing: 15,
    ink: sharePosters.impacto.ink,
    opacity: 0.39,
  },
  nocturno: {
    anchorX: 0.36,
    anchorY: 0.41,
    strokeWidth: 1.8,
    spacing: 8,
    ink: sharePosters.nocturno.detail,
    opacity: 0.84,
    accent: sharePosters.nocturno.accent,
  },
} satisfies Record<GridShareSet, GridLineTreatment>;

export function gridLineTreatment(
  set: GridShareSet,
  design: GridShareDesignId,
  isDark: boolean,
): GridLineTreatment {
  const treatment: GridLineTreatment = { ...treatments[set], maskCenter: true };
  if (set !== 'original' && set !== 'abstract' && set !== 'sketch') return treatment;

  if (design === 'overlayWhite' || design === 'overlayBlack') {
    return {
      ...treatment,
      ink: design === 'overlayWhite' ? '#FFFFFF' : '#000000',
      opacity: Math.min(treatment.opacity * 0.7, 0.28),
    };
  }

  if (isDark || design === 'recap') {
    treatment.ink =
      set === 'original' ? ember.dark.accent : set === 'sketch' ? ember.dark.textMuted : '#FFFFFF';
  }
  if (design === 'recap') {
    treatment.anchorX -= 0.035;
    treatment.anchorY += set === 'abstract' ? 0.06 : 0.13;
  }

  return treatment;
}
