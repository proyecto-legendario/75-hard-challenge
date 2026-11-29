import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme, type ColorTokens } from '@/theme';

/** Circular progress (0–1). The label inside is passed as children. */
export function ProgressRing({
  progress,
  size = 'large',
  color = 'accent',
  children,
  accessibilityLabel,
}: {
  progress: number;
  size?: 'large' | 'small';
  color?: keyof ColorTokens;
  children?: ReactNode;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const dim = size === 'large' ? theme.sizes.ringLarge : theme.sizes.ringSmall;
  const stroke = size === 'large' ? theme.sizes.ringStroke : theme.sizes.ringStrokeSmall;
  const r = (dim - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const square = theme.presetId === 'hardline';
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
      style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={dim} height={dim} style={{ position: 'absolute' }}>
        <Circle
          cx={dim / 2}
          cy={dim / 2}
          r={r}
          stroke={theme.colors.ringTrack}
          strokeWidth={stroke}
          fill="none"
        />
        {p > 0 ? (
          <Circle
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            stroke={theme.colors[color]}
            strokeWidth={stroke}
            strokeLinecap={square ? 'butt' : 'round'}
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - p)}
            fill="none"
            transform={`rotate(-90 ${dim / 2} ${dim / 2})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}
