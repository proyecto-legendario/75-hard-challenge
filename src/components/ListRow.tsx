import type { ReactNode } from 'react';
import { Pressable, Switch, View, type AccessibilityState } from 'react-native';

import { useTheme, type ColorTokens } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: IconName;
  iconColor?: keyof ColorTokens;
  onPress?: () => void;
  /** Renders a switch instead of a chevron. */
  toggle?: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean };
  right?: ReactNode;
  destructive?: boolean;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  showChevron?: boolean;
}

export function ListRow({
  title,
  subtitle,
  value,
  icon,
  iconColor = 'text',
  onPress,
  toggle,
  right,
  destructive,
  accessibilityHint,
  accessibilityState,
  showChevron = true,
}: ListRowProps) {
  const theme = useTheme();
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space.md,
        minHeight: theme.sizes.hitTarget + theme.space.sm,
        paddingVertical: theme.space.sm,
      }}
    >
      {icon ? <Icon name={icon} color={destructive ? 'danger' : iconColor} /> : null}
      <View style={{ flex: 1, gap: theme.space.xxs }}>
        <Text variant="body" color={destructive ? 'danger' : 'text'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="callout" color="textMuted" numberOfLines={1} style={{ maxWidth: '45%' }}>
          {value}
        </Text>
      ) : null}
      {right}
      {toggle ? (
        <Switch
          value={toggle.value}
          onValueChange={toggle.onChange}
          disabled={toggle.disabled}
          trackColor={{ true: theme.colors.accent, false: theme.colors.surfaceRaised }}
          thumbColor={theme.colors.surface}
          ios_backgroundColor={theme.colors.surfaceRaised}
          accessibilityLabel={title}
        />
      ) : onPress && showChevron ? (
        <Icon name="chevron.right" color="textSubtle" size={theme.sizes.iconSmall} />
      ) : null}
    </View>
  );
  if (!onPress || toggle)
    return <View style={{ paddingHorizontal: theme.space.lg }}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: theme.space.lg,
        backgroundColor: pressed ? theme.colors.surfaceRaised : 'transparent',
      })}
    >
      {content}
    </Pressable>
  );
}

/** Grouped list container with hairline separators. */
export function ListGroup({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const ember = theme.presetId === 'ember';
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View
      style={{
        backgroundColor: ember ? theme.colors.background : theme.colors.surface,
        borderRadius: ember ? 0 : theme.radii.lg,
        borderTopWidth: ember ? theme.sizes.hairline : undefined,
        borderBottomWidth: ember ? theme.sizes.hairline : undefined,
        overflow: 'hidden',
        borderWidth: theme.presetId === 'hardline' ? theme.sizes.hairline : 0,
        borderColor: theme.colors.border,
      }}
    >
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? (
            <View
              style={{
                borderTopWidth: theme.sizes.hairline,
                borderTopColor: theme.colors.border,
                marginLeft: theme.space.lg,
              }}
            />
          ) : null}
          {child}
        </View>
      ))}
    </View>
  );
}
