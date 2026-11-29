import { SymbolView, type SFSymbol } from 'expo-symbols';

import { useTheme, type ColorTokens } from '@/theme';

export type IconName = SFSymbol;

/** SF Symbol, tinted from the theme. Decorative: label the control around it instead. */
export function Icon({
  name,
  color = 'text',
  size,
  weight = 'semibold',
}: {
  name: IconName;
  color?: keyof ColorTokens;
  size?: number;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold' | 'heavy';
}) {
  const theme = useTheme();
  const s = size ?? theme.sizes.icon;
  return (
    <SymbolView
      name={name}
      size={s}
      tintColor={theme.colors[color]}
      weight={weight}
      type="monochrome"
      style={{ width: s, height: s }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
