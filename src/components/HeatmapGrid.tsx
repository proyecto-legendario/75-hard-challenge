import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import type { DayStatus, HeatmapCell } from '@/engine/types';
import { useTheme, type ColorTokens } from '@/theme';

import { Text } from './Text';

export const HEAT_COLOR: Record<DayStatus, keyof ColorTokens> = {
  complete: 'heatComplete',
  partial: 'heatPartial',
  missed: 'heatMissed',
  upcoming: 'heatUpcoming',
  today: 'heatUpcoming',
};

/**
 * GitHub-style grid of challenge days. Color is never the only signal: partial
 * cells are half-filled, missed cells carry an inner mark, today is outlined.
 */
export function HeatmapGrid({
  cells,
  columns = 15,
  cellSize,
  cellGap,
  accessibilityLabel,
  monochromeInk,
  cellColors,
}: {
  cells: readonly HeatmapCell[];
  columns?: number;
  /** Fixed size (share cards). Otherwise cells fill the available width. */
  cellSize?: number;
  cellGap?: number;
  accessibilityLabel: string;
  monochromeInk?: string;
  cellColors?: ColorTokens;
}) {
  const theme = useTheme();
  const colors = cellColors ?? theme.colors;
  const gap = cellGap ?? theme.sizes.heatGap;
  const [width, setWidth] = useState(0);
  const size =
    cellSize ??
    (width > 0 ? Math.floor((width - gap * (columns - 1)) / columns) : theme.sizes.heatCell);
  const radius = theme.presetId === 'hardline' ? 0 : Math.max(2, Math.round(size / 5));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={cellSize ? undefined : onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap,
        width: cellSize ? columns * size + (columns - 1) * gap : '100%',
      }}
    >
      {cells.map((cell) => {
        const bg = colors[HEAT_COLOR[cell.status]];
        return (
          <View
            key={cell.dayKey}
            style={{
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: monochromeInk
                ? cell.status === 'complete'
                  ? monochromeInk
                  : 'transparent'
                : cell.status === 'partial'
                  ? colors.heatUpcoming
                  : bg,
              borderWidth:
                cell.status === 'today'
                  ? Math.max(2, size / 7)
                  : monochromeInk && cell.status !== 'complete'
                    ? 1
                    : 0,
              borderColor: monochromeInk ?? colors.heatToday,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {cell.status === 'partial' ? (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: '50%',
                  backgroundColor: monochromeInk ?? colors.heatPartial,
                }}
              />
            ) : null}
            {cell.status === 'missed' ? (
              <View
                style={{
                  width: monochromeInk ? size * 0.65 : Math.max(2, size / 4),
                  height: monochromeInk ? 1 : Math.max(2, size / 4),
                  transform: monochromeInk ? [{ rotate: '-45deg' }] : undefined,
                  borderRadius: size,
                  backgroundColor: monochromeInk ?? colors.surface,
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function HeatmapLegend({
  labels,
}: {
  labels: Record<'complete' | 'partial' | 'missed' | 'upcoming', string>;
}) {
  const theme = useTheme();
  const s = theme.sizes.heatCell - 2;
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.md }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {(['complete', 'partial', 'missed', 'upcoming'] as const).map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.xs }}>
          <View
            style={{
              width: s,
              height: s,
              borderRadius: theme.radii.sm / 2,
              backgroundColor: theme.colors[HEAT_COLOR[k]],
            }}
          />
          <Text variant="caption" color="textMuted">
            {labels[k]}
          </Text>
        </View>
      ))}
    </View>
  );
}
