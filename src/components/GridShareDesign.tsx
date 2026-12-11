import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HeatmapCell } from '@/engine/types';
import { useTheme } from '@/theme';

import { HeatmapGrid } from './HeatmapGrid';
import { Text } from './Text';
import { fitShareGrid } from './shareGridLayout';

export type GridShareDesignId = 'classic' | 'recap' | 'overlay';

export interface GridShareContent {
  kind: 'grid';
  design: GridShareDesignId;
  eyebrow: string;
  completed: string;
  goal: string;
  headline?: string;
  cells: readonly HeatmapCell[];
  streak: { label: string; value: string };
  water?: string;
  topGenres?: { label: string; items: string[]; pages?: string };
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
  const grid = fitShareGrid(
    gridFrame.width,
    gridFrame.height,
    content.cells.length,
    classic ? (content.cells.length > 150 ? 18 : 10) : content.cells.length > 150 ? 22 : 15,
    classic ? theme.sizes.heatGap : theme.space.xxs,
    classic ? theme.space.xl : theme.space.md,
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
          <Text variant="bodyStrong" color={muted} style={shadow} maxFontSizeMultiplier={1}>
            {content.goal}
          </Text>
        </View>
      </View>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setGridFrame({ width: layout.width, height: layout.height });
        }}
        style={{
          flex: overlay ? undefined : 1,
          height: overlay ? theme.sizes.shareCardHeight / 4 : undefined,
          minHeight: 0,
          justifyContent: 'center',
          alignItems: classic ? 'center' : 'flex-start',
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm }}>
          <Text variant="bodyStrong" color={ink} style={shadow} maxFontSizeMultiplier={1}>
            {content.streak.value} · {content.streak.label}
          </Text>
          {content.water ? (
            <Text variant="callout" color={ink} style={shadow} maxFontSizeMultiplier={1}>
              {content.water}
            </Text>
          ) : null}
        </View>
        {content.topGenres ? (
          <View style={{ gap: theme.space.xxs }}>
            <Text variant="caption" color={muted} style={shadow} maxFontSizeMultiplier={1}>
              {content.topGenres.label}
            </Text>
            <Text variant="caption" color={ink} style={shadow} maxFontSizeMultiplier={1}>
              {content.topGenres.items.join(' · ')}
            </Text>
            {content.topGenres.pages ? (
              <Text variant="caption" color={muted} style={shadow} maxFontSizeMultiplier={1}>
                {content.topGenres.pages}
              </Text>
            ) : null}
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
