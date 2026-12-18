/**
 * Design tokens. Every color, size, radius, shadow and duration the app uses
 * comes from here (via presets.ts). Components read them through useTheme();
 * screens never contain raw values. See THEMING.md.
 */
import type { TextStyle } from 'react-native';

export interface ColorTokens {
  /** App background behind everything. */
  background: string;
  /** Cards, list groups. */
  surface: string;
  /** Pressed / emphasised surfaces, inputs. */
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  /** Lowest-emphasis text; still ≥ 4.5:1 on background for body sizes where used. */
  textSubtle: string;
  /** Primary brand / call-to-action color. */
  accent: string;
  /** Text and icons drawn on top of `accent`. */
  onAccent: string;
  /** Tinted background for accent-related chips. */
  accentMuted: string;
  success: string;
  onSuccess: string;
  warning: string;
  danger: string;
  onDanger: string;
  dangerMuted: string;
  /** Heatmap and day states. Share cards and widgets use the same values. */
  heatComplete: string;
  heatPartial: string;
  heatMissed: string;
  heatUpcoming: string;
  heatToday: string;
  /** Progress ring track. */
  ringTrack: string;
  /** Scrim behind modals. */
  overlay: string;
}

export type TypeVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'callout'
  | 'caption'
  | 'label'
  | 'numeric';

export type Typography = Record<TypeVariant, TextStyle>;

export const sketchShareColors = {
  paper: '#82CEF3',
  ink: '#122B38',
  lightInk: '#D7F3FF',
} as const;

export const abstractShareColors = { black: '#080808', white: '#FAF9F2' } as const;

export const shareMonochrome = {
  black: '#000000',
  white: '#FFFFFF',
} as const;

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;
export type SpaceToken = keyof typeof spacing;

export interface Radii {
  sm: number;
  md: number;
  lg: number;
  pill: number;
}

export interface ShadowStyle {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
}

export interface Shadows {
  none: ShadowStyle;
  card: ShadowStyle;
  raised: ShadowStyle;
}

export const motion = {
  fast: 120,
  normal: 220,
  slow: 420,
} as const;

/** Fixed sizes used by components (hit targets, rings, cells). */
export const sizes = {
  hitTarget: 44,
  checkCircle: 30,
  icon: 22,
  iconSmall: 16,
  ringLarge: 168,
  ringSmall: 44,
  ringStroke: 14,
  ringStrokeSmall: 5,
  heatCell: 14,
  heatGap: 4,
  thumb: 56,
  hairline: 1,
  border: 2,
  shareCardWidth: 360,
  shareCardHeight: 450,
  /** Day number on milestone share cards. */
  shareDisplay: 112,
} as const;

export interface Theme {
  presetId: string;
  isDark: boolean;
  colors: ColorTokens;
  type: Typography;
  space: typeof spacing;
  radii: Radii;
  shadow: Shadows;
  motion: typeof motion;
  sizes: typeof sizes;
}
