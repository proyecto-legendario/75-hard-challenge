import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, type SpaceToken } from '@/theme';

import { Text } from './Text';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Adds top safe-area padding (screens without a native header). */
  edgeTop?: boolean;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Page container: background, gutters, safe areas, optional sticky footer. */
export function Screen({
  children,
  scroll = true,
  edgeTop = false,
  footer,
  refreshing,
  onRefresh,
  contentStyle,
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const padding = {
    paddingHorizontal: theme.space.lg,
    paddingTop: edgeTop ? insets.top + theme.space.md : theme.space.lg,
    paddingBottom: footer ? theme.space.lg : insets.bottom + theme.space.xxl,
    gap: theme.space.lg,
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {scroll ? (
        <ScrollView
          contentInsetAdjustmentBehavior={edgeTop ? 'never' : 'automatic'}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[padding, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                tintColor={theme.colors.textMuted}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: theme.space.lg,
            paddingTop: theme.space.md,
            paddingBottom: insets.bottom + theme.space.md,
            borderTopWidth: theme.sizes.hairline,
            borderTopColor: theme.colors.border,
            backgroundColor: theme.colors.background,
            gap: theme.space.sm,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/** Large in-page title for tab screens (they have no native header). */
export function ScreenTitle({
  eyebrow,
  title,
  right,
}: {
  eyebrow?: string;
  title: string;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: theme.space.md }}>
      <View style={{ flex: 1, gap: theme.space.xxs }}>
        {eyebrow ? (
          <Text variant="label" color={theme.presetId === 'ember' ? 'accent' : 'textMuted'}>
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function Section({
  title,
  children,
  gap = 'sm',
}: {
  title?: string;
  children: ReactNode;
  gap?: SpaceToken;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[gap] }}>
      {title ? (
        <Text variant="label" color="textMuted" style={{ paddingHorizontal: theme.space.xs }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Row({
  children,
  gap = 'sm',
  style,
}: {
  children: ReactNode;
  gap?: SpaceToken;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.space[gap] }, style]}>
      {children}
    </View>
  );
}

export function Spacer() {
  return <View style={{ flex: 1 }} />;
}
