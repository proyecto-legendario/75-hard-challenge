import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

/** Honest one-time-purchase offer: what you get, the exact price, no timers or tricks. */
export function PaywallCard({
  title,
  body,
  features,
  priceLabel,
  priceCaption,
  buyLabel,
  onBuy,
  buying,
  buyDisabled,
}: {
  title: string;
  body: string;
  features: string[];
  priceLabel: string;
  priceCaption: string;
  buyLabel: string;
  onBuy: () => void;
  buying: boolean;
  buyDisabled: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.lg,
        borderWidth: theme.sizes.border,
        borderColor: theme.colors.borderStrong,
        padding: theme.space.xl,
        gap: theme.space.lg,
      }}
    >
      <View style={{ gap: theme.space.sm }}>
        <Text variant="title">{title}</Text>
        <Text variant="callout" color="textMuted">
          {body}
        </Text>
      </View>
      <View style={{ gap: theme.space.md }}>
        {features.map((f) => (
          <View
            key={f}
            style={{ flexDirection: 'row', gap: theme.space.md, alignItems: 'flex-start' }}
          >
            <Icon name="checkmark" color="accent" size={theme.sizes.iconSmall} weight="bold" />
            <Text variant="callout" style={{ flex: 1 }}>
              {f}
            </Text>
          </View>
        ))}
      </View>
      <View
        style={{ gap: theme.space.xxs }}
        accessible
        accessibilityLabel={`${priceLabel}, ${priceCaption}`}
      >
        <Text variant="numeric">{priceLabel}</Text>
        <Text variant="caption" color="textMuted">
          {priceCaption}
        </Text>
      </View>
      <Button label={buyLabel} onPress={onBuy} loading={buying} disabled={buyDisabled} block />
    </View>
  );
}
