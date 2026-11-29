import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme, type ColorTokens, type TypeVariant } from '@/theme';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: keyof ColorTokens;
  align?: 'left' | 'center' | 'right';
}

/** Themed text. Scales with Dynamic Type; display sizes are capped so layouts hold. */
export function Text({ variant = 'body', color = 'text', align, style, ...rest }: TextProps) {
  const theme = useTheme();
  const isHeader = variant === 'title' || variant === 'heading';
  const cap = variant === 'display' ? 1.3 : variant === 'title' ? 1.6 : 2.2;
  return (
    <RNText
      accessibilityRole={isHeader ? 'header' : undefined}
      maxFontSizeMultiplier={cap}
      {...rest}
      style={[
        theme.type[variant],
        { color: theme.colors[color] },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
