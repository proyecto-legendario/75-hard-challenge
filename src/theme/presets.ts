import {
  motion,
  sizes,
  spacing,
  type ColorTokens,
  type Radii,
  type Shadows,
  type Theme,
  type Typography,
} from './tokens';

/**
 * Theme presets. Add a preset by copying one entry and changing values; the
 * rest of the app (heatmap, share cards, widgets) follows automatically.
 */
export interface ThemePreset {
  id: ThemePresetId;
  light: ColorTokens;
  dark: ColorTokens;
  radii: Radii;
  /** Display/heading weight and letter case give each preset its voice. */
  headingWeight: '700' | '800' | '900';
  labelUppercase: boolean;
}

export const THEME_PRESET_IDS = ['ember', 'hardline', 'calm'] as const;
export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

/** Default: warm paper / ink with a signal-orange accent. */
const ember: ThemePreset = {
  id: 'ember',
  headingWeight: '800',
  labelUppercase: true,
  radii: { sm: 8, md: 14, lg: 22, pill: 999 },
  light: {
    background: '#F4F2EE',
    surface: '#FFFFFF',
    surfaceRaised: '#ECE9E3',
    border: '#E2DED6',
    borderStrong: '#1A1A1A',
    text: '#111111',
    textMuted: '#4A4743',
    textSubtle: '#6B6762',
    accent: '#C8380B',
    onAccent: '#FFFFFF',
    accentMuted: '#FBE1D7',
    success: '#167A43',
    onSuccess: '#FFFFFF',
    warning: '#9A5B00',
    danger: '#B42318',
    onDanger: '#FFFFFF',
    dangerMuted: '#FBE4E1',
    heatComplete: '#C8380B',
    heatPartial: '#F4A58A',
    heatMissed: '#3A3633',
    heatUpcoming: '#E2DED6',
    heatToday: '#111111',
    ringTrack: '#E2DED6',
    overlay: 'rgba(17,17,17,0.45)',
  },
  dark: {
    background: '#0B0B0C',
    surface: '#161617',
    surfaceRaised: '#222224',
    border: '#2A2A2D',
    borderStrong: '#F4F2EE',
    text: '#F4F2EE',
    textMuted: '#B9B5AE',
    textSubtle: '#8F8B85',
    accent: '#FF5A26',
    onAccent: '#0B0B0C',
    accentMuted: '#3A1A0F',
    success: '#3DD68C',
    onSuccess: '#0B0B0C',
    warning: '#FFB547',
    danger: '#FF6B5E',
    onDanger: '#0B0B0C',
    dangerMuted: '#3A1614',
    heatComplete: '#FF5A26',
    heatPartial: '#8A3A1E',
    heatMissed: '#77706B',
    heatUpcoming: '#222224',
    heatToday: '#F4F2EE',
    ringTrack: '#2A2A2D',
    overlay: 'rgba(0,0,0,0.6)',
  },
};

/** "Hard mode": pure black and white, hazard yellow, square corners, heavy type. */
const hardline: ThemePreset = {
  id: 'hardline',
  headingWeight: '900',
  labelUppercase: true,
  radii: { sm: 0, md: 2, lg: 4, pill: 4 },
  light: {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceRaised: '#F0F0F0',
    border: '#000000',
    borderStrong: '#000000',
    text: '#000000',
    textMuted: '#2B2B2B',
    textSubtle: '#4D4D4D',
    accent: '#000000',
    onAccent: '#FFE600',
    accentMuted: '#FFF7A8',
    success: '#000000',
    onSuccess: '#FFE600',
    warning: '#6B5B00',
    danger: '#C8102E',
    onDanger: '#FFFFFF',
    dangerMuted: '#FFE3E8',
    heatComplete: '#000000',
    heatPartial: '#8C8C8C',
    heatMissed: '#C8102E',
    heatUpcoming: '#E6E6E6',
    heatToday: '#FFE600',
    ringTrack: '#E6E6E6',
    overlay: 'rgba(0,0,0,0.55)',
  },
  dark: {
    background: '#000000',
    surface: '#0D0D0D',
    surfaceRaised: '#1C1C1C',
    border: '#FFFFFF',
    borderStrong: '#FFFFFF',
    text: '#FFFFFF',
    textMuted: '#D6D6D6',
    textSubtle: '#ADADAD',
    accent: '#FFE600',
    onAccent: '#000000',
    accentMuted: '#332E00',
    success: '#FFE600',
    onSuccess: '#000000',
    warning: '#FFE600',
    danger: '#FF3B4F',
    onDanger: '#000000',
    dangerMuted: '#330A10',
    heatComplete: '#FFE600',
    heatPartial: '#7A7A7A',
    heatMissed: '#FF3B4F',
    heatUpcoming: '#1C1C1C',
    heatToday: '#FFFFFF',
    ringTrack: '#262626',
    overlay: 'rgba(0,0,0,0.7)',
  },
};

/** Calm: slate and teal, softer corners. For people who want less shouting. */
const calm: ThemePreset = {
  id: 'calm',
  headingWeight: '700',
  labelUppercase: false,
  radii: { sm: 10, md: 16, lg: 26, pill: 999 },
  light: {
    background: '#F3F6F7',
    surface: '#FFFFFF',
    surfaceRaised: '#E6ECEE',
    border: '#D5DEE1',
    borderStrong: '#14262B',
    text: '#10201F',
    textMuted: '#3F5356',
    textSubtle: '#5A6D70',
    accent: '#0F6E66',
    onAccent: '#FFFFFF',
    accentMuted: '#D3ECE9',
    success: '#0F6E66',
    onSuccess: '#FFFFFF',
    warning: '#8A5A00',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
    dangerMuted: '#F7E1DF',
    heatComplete: '#0F6E66',
    heatPartial: '#7FC4BC',
    heatMissed: '#7C8B8E',
    heatUpcoming: '#E1E8EA',
    heatToday: '#10201F',
    ringTrack: '#D5DEE1',
    overlay: 'rgba(16,32,31,0.4)',
  },
  dark: {
    background: '#0C1416',
    surface: '#13201F',
    surfaceRaised: '#1C2C2D',
    border: '#24393A',
    borderStrong: '#E6F0F0',
    text: '#E6F0F0',
    textMuted: '#A9BDBE',
    textSubtle: '#86999A',
    accent: '#3CCFBF',
    onAccent: '#08201E',
    accentMuted: '#123634',
    success: '#3CCFBF',
    onSuccess: '#08201E',
    warning: '#F2B65A',
    danger: '#FF8A80',
    onDanger: '#2A0B08',
    dangerMuted: '#3A1A18',
    heatComplete: '#3CCFBF',
    heatPartial: '#1F6E66',
    heatMissed: '#6F8486',
    heatUpcoming: '#1C2C2D',
    heatToday: '#E6F0F0',
    ringTrack: '#24393A',
    overlay: 'rgba(0,0,0,0.6)',
  },
};

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = { ember, hardline, calm };
export const DEFAULT_PRESET: ThemePresetId = 'ember';

function typography(preset: ThemePreset): Typography {
  const heading = preset.headingWeight;
  return {
    display: {
      fontSize: 64,
      lineHeight: 68,
      fontWeight: heading,
      letterSpacing: -2,
      fontVariant: ['tabular-nums'],
    },
    title: { fontSize: 30, lineHeight: 36, fontWeight: heading, letterSpacing: -0.6 },
    heading: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.2 },
    body: { fontSize: 17, lineHeight: 24, fontWeight: '400' },
    bodyStrong: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
    callout: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
    caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
    label: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '700',
      letterSpacing: preset.labelUppercase ? 1.2 : 0.2,
      textTransform: preset.labelUppercase ? 'uppercase' : 'none',
    },
    numeric: { fontSize: 22, lineHeight: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  };
}

function shadows(isDark: boolean): Shadows {
  const color = '#000000';
  return {
    none: {
      shadowColor: color,
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
    },
    card: {
      shadowColor: color,
      shadowOpacity: isDark ? 0 : 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    raised: {
      shadowColor: color,
      shadowOpacity: isDark ? 0.4 : 0.14,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
  };
}

export function isThemePresetId(v: unknown): v is ThemePresetId {
  return typeof v === 'string' && (THEME_PRESET_IDS as readonly string[]).includes(v);
}

export function buildTheme(presetId: ThemePresetId, isDark: boolean): Theme {
  const preset = THEME_PRESETS[presetId];
  return {
    presetId,
    isDark,
    colors: isDark ? preset.dark : preset.light,
    type: typography(preset),
    space: spacing,
    radii: preset.radii,
    shadow: shadows(isDark),
    motion,
    sizes,
  };
}
