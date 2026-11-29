import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme, type ColorTokens, type SpaceToken } from '@/theme';

export interface CardProps extends ViewProps {
  padding?: SpaceToken;
  tone?: keyof ColorTokens;
  outlined?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  padding = 'lg',
  tone = 'surface',
  outlined = false,
  style,
  ...rest
}: CardProps) {
  const theme = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: theme.colors[tone],
          borderRadius: theme.radii.lg,
          padding: theme.space[padding],
          borderWidth: outlined
            ? theme.sizes.border
            : theme.presetId === 'hardline'
              ? theme.sizes.hairline
              : 0,
          borderColor: outlined ? theme.colors.borderStrong : theme.colors.border,
        },
        theme.shadow.card,
        style,
      ]}
    />
  );
}
