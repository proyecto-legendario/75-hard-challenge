import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HeatmapCell } from '@/engine/types';
import Svg, { Path } from 'react-native-svg';

import { abstractShareColors, shareMonochrome, useTheme, type Theme } from '@/theme';

import { HeatmapGrid } from './HeatmapGrid';
import type { IconName } from './Icon';
import { Text, type TextProps } from './Text';
import { fitShareGrid } from './shareGridLayout';

export type GridShareSet = 'original' | 'abstract';

export type GridShareDesignId = 'classic' | 'recap' | 'overlayWhite' | 'overlayBlack';

export function isGridOverlay(design: GridShareDesignId): boolean {
  return design === 'overlayWhite' || design === 'overlayBlack';
}

export const abstractType = {
  medium: { fontFamily: 'BricolageMedium', fontWeight: 'normal' },
  heavy: { fontFamily: 'BricolageHeavy', fontWeight: 'normal' },
} as const;

export function gridSharePalette(theme: Theme, content: GridShareContent) {
  const { design, set, photoUri } = content;
  const abstract = set === 'abstract';
  const light =
    design === 'recap' || design === 'overlayWhite' || (design === 'classic' && theme.isDark);
  const overlay = isGridOverlay(design);
  const blackText = design === 'overlayBlack';
  const ink = abstract
    ? light
      ? abstractShareColors.white
      : abstractShareColors.black
    : design === 'classic'
      ? theme.colors.text
      : blackText
        ? shareMonochrome.black
        : shareMonochrome.white;
  return {
    background: overlay
      ? 'transparent'
      : abstract
        ? light
          ? abstractShareColors.black
          : abstractShareColors.white
        : design === 'recap'
          ? shareMonochrome.black
          : theme.colors.background,
    value: {
      color: ink,
      ...(abstract ? abstractType.medium : {}),
      ...(!abstract && overlay
        ? {
            textShadowColor: blackText ? shareMonochrome.white : shareMonochrome.black,
            textShadowRadius: theme.space.xs,
            textShadowOffset: { width: 0, height: theme.space.xxs },
          }
        : {}),
    },
    outline:
      abstract && photoUri
        ? light
          ? abstractShareColors.black
          : abstractShareColors.white
        : undefined,
    label: {
      color: !abstract && design === 'classic' ? theme.colors.textMuted : ink,
      opacity: abstract || design === 'classic' ? 1 : 0.85,
    },
  };
}

const outlineOffsets = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

export function GridSheetText({ outline, style, ...props }: TextProps & { outline?: string }) {
  if (!outline) return <Text {...props} style={style} />;
  return (
    <View style={{ flexShrink: 1 }}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      >
        {outlineOffsets.map(([x, y]) => (
          <Text
            key={`${x}/${y}`}
            {...props}
            style={[
              style,
              StyleSheet.absoluteFill,
              { color: outline, transform: [{ translateX: x }, { translateY: y }] },
            ]}
          />
        ))}
      </View>
      <Text {...props} style={style} />
    </View>
  );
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
  water?: GridMetric;
  workouts?: readonly (GridMetric & { icon: IconName })[];
  pages?: GridMetric;
  topGenres?: { label: string; items: string[] };
  photoUri?: string;
}

export function GridShareDesign({ content }: { content: GridShareContent }) {
  const theme = useTheme();
  const [gridFrame, setGridFrame] = useState({ width: 0, height: 0 });
  const palette = gridSharePalette(theme, content);
  const abstract = content.set === 'abstract';
  const columns = content.cells.length > 150 ? 22 : 12;
  const gap = theme.space.xxs;
  const cellSize = theme.space.lg;
  const rows = Math.ceil(content.cells.length / columns);
  const gridHeight = Math.max(
    0,
    Math.min(rows * (cellSize + gap) - gap, theme.sizes.shareCardHeight / 2.8),
  );
  const grid = fitShareGrid(
    gridFrame.width,
    gridFrame.height,
    content.cells.length,
    columns,
    gap,
    cellSize,
  );
  const valueStyle = [
    palette.value,
    abstract ? abstractType.heavy : { fontWeight: theme.type.heading.fontWeight },
  ];
  const labelStyle = [palette.value, palette.label];
  const headingStyle =
    !abstract && content.design === 'classic' ? { color: theme.colors.accent } : palette.value;
  const metric = ({ label, value, icon }: GridMetric & { icon?: IconName }) => (
    <View
      key={label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.xs, maxWidth: '100%' }}
    >
      {icon ? (
        <SymbolView name={icon} size={theme.sizes.iconSmall} tintColor={palette.value.color} />
      ) : null}
      <View style={{ flexShrink: 1 }}>
        <GridSheetText
          outline={palette.outline}
          variant="caption"
          style={labelStyle}
          maxFontSizeMultiplier={1}
        >
          {label}
        </GridSheetText>
        <GridSheetText
          outline={palette.outline}
          variant="bodyStrong"
          style={valueStyle}
          maxFontSizeMultiplier={1}
        >
          {value}
        </GridSheetText>
      </View>
    </View>
  );

  return (
    <>
      <View style={{ gap: theme.space.xxs, paddingTop: abstract ? theme.space.xxl : 0 }}>
        <GridSheetText
          outline={palette.outline}
          variant="label"
          style={headingStyle}
          maxFontSizeMultiplier={1}
          numberOfLines={2}
        >
          {content.eyebrow}
        </GridSheetText>
        {content.headline ? (
          <GridSheetText
            outline={palette.outline}
            variant="bodyStrong"
            style={headingStyle}
            maxFontSizeMultiplier={1}
          >
            {content.headline}
          </GridSheetText>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: theme.space.sm,
          }}
        >
          <GridSheetText
            outline={palette.outline}
            variant="display"
            style={abstract ? valueStyle : palette.value}
            maxFontSizeMultiplier={1}
          >
            {content.completed}
          </GridSheetText>
          <GridSheetText
            outline={palette.outline}
            variant="caption"
            style={labelStyle}
            maxFontSizeMultiplier={1}
          >
            {content.goal}
          </GridSheetText>
        </View>
      </View>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setGridFrame({ width: layout.width, height: layout.height });
        }}
        style={{
          height: Math.max(0, gridHeight),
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
            monochromeInk={abstract ? palette.value.color : undefined}
          />
        ) : null}
      </View>
      {abstract ? (
        <Svg
          width="100%"
          height={48}
          viewBox="0 0 320 48"
          preserveAspectRatio="none"
          accessible={false}
        >
          <Path
            d="M0 22H178 M238 22H320 M0 30H164 M245 30H320 M0 38H157 M239 38H320 M0 46H320"
            fill="none"
            stroke={palette.value.color}
            strokeWidth={1.5}
          />
          <Path
            d="M164 38L186 8 M178 23Q196 26 204 12 M206 9L187 40 M213 33C195 29 228 0 239 12C254 31 217 44 213 33L221 22 M213 33Q219 45 237 36"
            fill="none"
            stroke={palette.value.color}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.5}
          />
        </Svg>
      ) : null}
      {content.water || content.pages || content.topGenres || content.workouts?.length ? (
        <View style={{ gap: theme.space.xs }}>
          {content.water || content.pages ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.space.xl }}>
              {content.water ? metric(content.water) : null}
              {content.pages ? metric(content.pages) : null}
            </View>
          ) : null}
          {content.topGenres ? (
            <View style={{ gap: theme.space.xxs }}>
              <GridSheetText
                outline={palette.outline}
                variant="caption"
                style={labelStyle}
                maxFontSizeMultiplier={1}
              >
                {content.topGenres.label}
              </GridSheetText>
              <GridSheetText
                outline={palette.outline}
                variant="bodyStrong"
                style={valueStyle}
                maxFontSizeMultiplier={1}
                numberOfLines={4}
              >
                {content.topGenres.items.join(' · ')}
              </GridSheetText>
            </View>
          ) : null}
          {content.workouts?.length ? (
            <View style={{ gap: theme.space.xs, flexDirection: 'row', flexWrap: 'wrap' }}>
              {content.workouts.map((workout) => (
                <View key={workout.label} style={{ width: '48%' }}>
                  {metric(workout)}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

/** Preview only. The checkerboard is a sibling of the captured card. */
export function ShareTransparencyPreview({ height }: { height: number }) {
  const theme = useTheme();
  const size = theme.space.xxl;
  const rows = Math.ceil(height / size);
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
