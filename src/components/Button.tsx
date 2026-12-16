import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { hapticTap } from '@/services/haptics';
import { useTheme, type ColorTokens } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Fills the container width. */
  block?: boolean;
  size?: 'regular' | 'small';
  accessibilityHint?: string;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

const VARIANT: Record<
  ButtonVariant,
  { bg: keyof ColorTokens | null; fg: keyof ColorTokens; border: keyof ColorTokens | null }
> = {
  primary: { bg: 'accent', fg: 'onAccent', border: null },
  secondary: { bg: 'surface', fg: 'text', border: 'borderStrong' },
  ghost: { bg: null, fg: 'accent', border: null },
  danger: { bg: 'danger', fg: 'onDanger', border: null },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  block = false,
  size = 'regular',
  accessibilityHint,
  selected,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const v = VARIANT[variant];
  const inactive = disabled || loading;
  const height = size === 'small' ? theme.sizes.hitTarget - 6 : theme.sizes.hitTarget + 10;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading, selected }}
      disabled={inactive}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: height,
          paddingHorizontal: size === 'small' ? theme.space.md : theme.space.xl,
          borderRadius: theme.radii.md,
          backgroundColor: v.bg ? theme.colors[v.bg] : 'transparent',
          borderWidth: v.border ? theme.sizes.border : 0,
          borderColor: v.border ? theme.colors[v.border] : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: block ? 'stretch' : 'flex-start',
          opacity: inactive ? 0.45 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors[v.fg]} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.sm }}>
          {icon ? <Icon name={icon} color={v.fg} size={theme.sizes.iconSmall} /> : null}
          <Text
            variant={size === 'small' ? 'caption' : 'bodyStrong'}
            color={v.fg}
            numberOfLines={2}
            align="center"
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** Square icon-only button with a required accessible label. */
export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  color = 'text',
  filled = false,
  expanded,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: keyof ColorTokens;
  filled?: boolean;
  /** Set for disclosure buttons so VoiceOver announces open/closed. */
  expanded?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), expanded }}
      disabled={disabled}
      hitSlop={theme.space.xs}
      onPress={onPress}
      style={({ pressed }) => ({
        width: theme.sizes.hitTarget,
        height: theme.sizes.hitTarget,
        borderRadius: theme.radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? theme.colors.surfaceRaised : 'transparent',
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}
