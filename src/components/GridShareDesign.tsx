import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HeatmapCell } from '@/engine/types';
import { useTheme } from '@/theme';

import { HeatmapGrid } from './HeatmapGrid';
import { Text } from './Text';
import { fitShareGrid } from './shareGridLayout';

export type GridShareDesignId = 'classic' | 'recap' | 'overlay';

interface GridMetric {
  label: string;
  value: string;
}

export interface GridShareContent {
  kind: 'grid';
  design: GridShareDesignId;
  eyebrow: string;
  completed: string;
  goal: string;
  headline?: string;
  cells: readonly HeatmapCell[];
  streak: GridMetric;
  water?: GridMetric;
  topGenres?: { label: string; items: string[]; pages?: GridMetric };
  photoUri?: string;
}

export function GridShareDesign({ content }: { content: GridShareContent }) {
  const theme = useTheme();
  const [gridFrame, setGridFrame] = useState({ width: 0, height: 0 });
  const classic = content.design === 'classic';
  const overlay = content.design === 'overlay';
  const ink = overlay && !theme.isDark ? 'surface' : 'text';
  const muted = overlay ? ink : 'textMuted';
  const shadow = overlay
    ? {
        textShadowColor: theme.isDark ? theme.colors.background : theme.colors.text,
        textShadowRadius: theme.space.xs,
        textShadowOffset: { width: 0, height: theme.space.xxs },
      }
    : undefined;
  const longAttempt = content.cells.length > 150;
  const columns = classic ? (longAttempt ? 18 : 10) : longAttempt ? 22 : overlay ? 15 : 12;
  const gap = classic ? theme.sizes.heatGap : theme.space.xxs;
  const cellSize = classic ? theme.space.xl : overlay ? theme.space.md : theme.space.lg;
  const rows = Math.ceil(content.cells.length / columns);
  const gridHeight = Math.min(
    rows * (cellSize + gap) - gap,
    theme.sizes.shareCardHeight / (overlay ? 5 : 2.8),
  );
  const grid = fitShareGrid(
    gridFrame.width,
    gridFrame.height,
    content.cells.length,
    columns,
    gap,
    cellSize,
  );
  const valueStyle = [shadow, { fontWeight: theme.type.heading.fontWeight }];
  const labelStyle = overlay ? [shadow, { opacity: 0.85 }] : undefined;
  const metric = ({ label, value }: GridMetric) => (
    <View key={label}>
      <Text variant="caption" color={muted} style={labelStyle} maxFontSizeMultiplier={1}>
        {label}
      </Text>
      <Text variant="bodyStrong" color={ink} style={valueStyle} maxFontSizeMultiplier={1}>
        {value}
      </Text>
    </View>
  );

  return (
    <>
      {overlay ? <View style={{ flex: 1 }} /> : null}
      <View style={{ gap: theme.space.xxs }}>
        <Text
          variant="label"
          color={overlay ? ink : 'accent'}
          style={shadow}
          maxFontSizeMultiplier={1}
        >
          {content.eyebrow}
        </Text>
        {content.headline ? (
          <Text variant="bodyStrong" color="accent" maxFontSizeMultiplier={1}>
            {content.headline}
          </Text>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: theme.space.sm,
          }}
        >
          <Text
            variant={overlay ? 'title' : 'display'}
            color={ink}
            style={shadow}
            maxFontSizeMultiplier={1}
          >
            {content.completed}
          </Text>
          <Text variant="caption" color={muted} style={labelStyle} maxFontSizeMultiplier={1}>
            {content.goal}
          </Text>
        </View>
      </View>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setGridFrame({ width: layout.width, height: layout.height });
        }}
        style={{
          height: Math.max(0, gridHeight),
          flexShrink: 1,
          alignItems: 'flex-start',
        }}
      >
        {gridFrame.height > 0 ? (
          <HeatmapGrid
            cells={content.cells}
            columns={grid.columns}
            cellSize={grid.cellSize}
            cellGap={grid.gap}
            accessibilityLabel=""
          />
        ) : null}
      </View>
      <View style={{ gap: theme.space.sm }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.space.xl }}>
          {metric(content.streak)}
          {content.water ? metric(content.water) : null}
        </View>
        {content.topGenres ? (
          <View style={{ gap: theme.space.xxs }}>
            <Text variant="caption" color={muted} style={labelStyle} maxFontSizeMultiplier={1}>
              {content.topGenres.label}
            </Text>
            <Text variant="bodyStrong" color={ink} style={valueStyle} maxFontSizeMultiplier={1}>
              {content.topGenres.items.join(' · ')}
            </Text>
            {content.topGenres.pages ? metric(content.topGenres.pages) : null}
          </View>
        ) : null}
      </View>
    </>
  );
}

/** Preview only. The checkerboard is a sibling of the captured card. */
export function ShareTransparencyPreview() {
  const theme = useTheme();
  const size = theme.space.xxl;
  const rows = Math.ceil(theme.sizes.shareCardHeight / size);
  const columns = Math.ceil(theme.sizes.shareCardWidth / size);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { borderRadius: theme.radii.lg, overflow: 'hidden' }]}
    >
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {Array.from({ length: columns }, (_, column) => (
            <View
              key={column}
              style={{
                width: size,
                height: size,
                backgroundColor:
                  (row + column) % 2 === 0 ? theme.colors.surface : theme.colors.border,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
