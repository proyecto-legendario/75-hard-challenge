import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HeatmapCell } from '@/engine/types';
import { shareMonochrome, useTheme, type Theme } from '@/theme';

import { HeatmapGrid } from './HeatmapGrid';
import type { IconName } from './Icon';
import { Text } from './Text';
import { fitShareGrid } from './shareGridLayout';

export type GridShareSet = 'original' | 'abstract';

export type GridShareDesignId = 'classic' | 'recap' | 'overlayWhite' | 'overlayBlack';

export function isGridOverlay(design: GridShareDesignId): boolean {
  return design === 'overlayWhite' || design === 'overlayBlack';
}

export function gridSharePalette(theme: Theme, design: GridShareDesignId) {
  const overlay = isGridOverlay(design);
  const blackText = design === 'overlayBlack';
  const ink =
    design === 'classic'
      ? theme.colors.text
      : blackText
        ? shareMonochrome.black
        : shareMonochrome.white;
  return {
    background: overlay
      ? 'transparent'
      : design === 'recap'
        ? shareMonochrome.black
        : theme.colors.background,
    value: {
      color: ink,
      ...(overlay
        ? {
            textShadowColor: blackText ? shareMonochrome.white : shareMonochrome.black,
            textShadowRadius: theme.space.xs,
            textShadowOffset: { width: 0, height: theme.space.xxs },
          }
        : {}),
    },
    label: {
      color: design === 'classic' ? theme.colors.textMuted : ink,
      opacity: design === 'classic' ? 1 : 0.85,
    },
  };
}

interface GridMetric {
  label: string;
  value: string;
}

export interface GridShareContent {
  kind: 'grid';
  set: GridShareSet;
  design: GridShareDesignId;
  eyebrow: string;
  completed: string;
  goal: string;
  headline?: string;
  cells: readonly HeatmapCell[];
  streak: GridMetric;
  water?: GridMetric;
  exerciseIcons?: readonly IconName[];
  topGenres?: { label: string; items: string[]; pages?: GridMetric };
  photoUri?: string;
}

export function GridShareDesign({ content }: { content: GridShareContent }) {
  const theme = useTheme();
  const [gridFrame, setGridFrame] = useState({ width: 0, height: 0 });
  const palette = gridSharePalette(theme, content.design);
  const overlay = isGridOverlay(content.design);
  const iconBackdrop =
    content.design === 'overlayBlack' ? shareMonochrome.white : shareMonochrome.black;
  const iconSize = theme.sizes.iconSmall;
  const columns = content.cells.length > 150 ? 22 : 12;
  const gap = theme.space.xxs;
  const cellSize = theme.space.lg;
  const rows = Math.ceil(content.cells.length / columns);
  const gridHeight = Math.min(rows * (cellSize + gap) - gap, theme.sizes.shareCardHeight / 2.8);
  const grid = fitShareGrid(
    gridFrame.width,
    gridFrame.height,
    content.cells.length,
    columns,
    gap,
    cellSize,
  );
  const valueStyle = [palette.value, { fontWeight: theme.type.heading.fontWeight }];
  const labelStyle = [palette.value, palette.label];
  const headingStyle =
    content.design === 'classic' ? { color: theme.colors.accent } : palette.value;
  const metric = ({ label, value }: GridMetric) => (
    <View key={label}>
      <Text variant="caption" style={labelStyle} maxFontSizeMultiplier={1}>
        {label}
      </Text>
      <Text variant="bodyStrong" style={valueStyle} maxFontSizeMultiplier={1}>
        {value}
      </Text>
    </View>
  );

  return (
    <>
      <View style={{ gap: theme.space.xxs }}>
        <Text variant="label" style={headingStyle} maxFontSizeMultiplier={1} numberOfLines={2}>
          {content.eyebrow}
        </Text>
        {content.headline ? (
          <Text variant="bodyStrong" style={headingStyle} maxFontSizeMultiplier={1}>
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
          <Text variant="display" style={palette.value} maxFontSizeMultiplier={1}>
            {content.completed}
          </Text>
          <Text variant="caption" style={labelStyle} maxFontSizeMultiplier={1}>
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
      <View style={{ gap: theme.space.xs }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.space.xl }}>
          {metric(content.streak)}
          {content.water ? metric(content.water) : null}
        </View>
        {content.exerciseIcons?.length ? (
          <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
            {content.exerciseIcons.map((icon) => (
              <View
                key={icon}
                style={{
                  backgroundColor: overlay ? iconBackdrop : undefined,
                  borderRadius: theme.radii.pill,
                  padding: theme.space.xs,
                }}
              >
                <SymbolView
                  name={icon}
                  size={iconSize}
                  tintColor={palette.value.color}
                  type="monochrome"
                  style={{ width: iconSize, height: iconSize }}
                />
              </View>
            ))}
          </View>
        ) : null}
        {content.topGenres ? (
          <View style={{ gap: theme.space.xxs }}>
            <Text variant="caption" style={labelStyle} maxFontSizeMultiplier={1}>
              {content.topGenres.label}
            </Text>
            <Text
              variant="bodyStrong"
              style={valueStyle}
              maxFontSizeMultiplier={1}
              numberOfLines={4}
            >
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
