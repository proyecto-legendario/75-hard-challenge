import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HeatmapCell } from '@/engine/types';

import { abstractShareColors, shareMonochrome, THEME_PRESETS, useTheme, type Theme } from '@/theme';

import { sketchPapers } from '@/theme/sketchPapers';
import { sharePosters, type PosterSet } from '@/theme/sharePosters';

import { HeatmapGrid } from './HeatmapGrid';
import type { IconName } from './Icon';
import { SketchShareGrid } from './SketchShareGrid';
import { Text, type TextProps } from './Text';
import { fitShareGrid, posterCellMarks } from './shareGridLayout';

export type GridShareSet = 'original' | 'abstract' | 'sketch' | PosterSet;

export function isPosterSet(set: GridShareSet): set is PosterSet {
  return Object.hasOwn(sharePosters, set);
}

const standardDesigns = ['classic', 'recap', 'overlayWhite', 'overlayBlack'] as const;
export type GridShareDesignId = (typeof standardDesigns)[number] | keyof typeof sketchPapers;
const sketchDesigns: readonly GridShareDesignId[] = [
  'classic',
  'recap',
  'blueberry',
  'guava',
  'mint',
  'overlayWhite',
  'overlayBlack',
];

export function gridDesignsFor(set: GridShareSet): readonly GridShareDesignId[] {
  if (isPosterSet(set)) return ['classic'];
  return set === 'sketch' ? sketchDesigns : standardDesigns;
}

export function isGridOverlay(design: GridShareDesignId): boolean {
  return design === 'overlayWhite' || design === 'overlayBlack';
}

export const abstractType = {
  medium: { fontFamily: 'BricolageMedium', fontWeight: 'normal' },
  heavy: { fontFamily: 'BricolageHeavy', fontWeight: 'normal' },
} as const;

export function gridSharePalette(theme: Theme, content: GridShareContent) {
  const { design, set, photoUri } = content;
  if (isPosterSet(set)) {
    const poster = sharePosters[set];
    return {
      background: poster.paper,
      value: { color: poster.ink },
      label: { color: poster.ink, opacity: 1 },
      outline: undefined,
      accent: undefined,
      cellColors: undefined,
      markOutline: undefined,
    };
  }
  const abstract = set === 'abstract';
  const sketch = set === 'sketch';
  const light =
    design === 'recap' || design === 'overlayWhite' || (design === 'classic' && theme.isDark);
  const overlay = isGridOverlay(design);
  const blackText = design === 'overlayBlack';
  const original = set === 'original';

  const ember = THEME_PRESETS.ember;
  const paper =
    sketch && (design === 'blueberry' || design === 'guava' || design === 'mint')
      ? sketchPapers[design]
      : undefined;
  const emberColors = light ? ember.dark : ember.light;
  const accent =
    (original || sketch) && !overlay ? (paper?.accent ?? emberColors.accent) : undefined;
  const ink =
    sketch || original
      ? (paper?.text ?? emberColors.text)
      : light
        ? abstractShareColors.white
        : abstractShareColors.black;
  return {
    background: overlay
      ? 'transparent'
      : abstract
        ? light
          ? abstractShareColors.black
          : abstractShareColors.white
        : (paper?.background ?? emberColors.background),
    value: {
      color: ink,
      ...(sketch
        ? { fontFamily: 'PatrickHand', fontWeight: 'normal' as const }
        : abstract
          ? abstractType.medium
          : {}),
      ...(!abstract && !sketch && overlay
        ? {
            textShadowColor: blackText ? shareMonochrome.white : shareMonochrome.black,
            textShadowRadius: theme.space.xs,
            textShadowOffset: { width: 0, height: theme.space.xxs },
          }
        : {}),
    },
    outline:
      sketch && photoUri
        ? light
          ? ember.dark.background
          : ember.light.background
        : abstract && photoUri
          ? light
            ? abstractShareColors.black
            : abstractShareColors.white
          : undefined,
    accent,
    cellColors: original ? emberColors : undefined,
    markOutline: original && overlay && photoUri ? emberColors.background : undefined,
    label: {
      color: original && !overlay ? emberColors.textMuted : ink,
      opacity: abstract || sketch || design === 'classic' ? 1 : 0.85,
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
  todayHasActivity?: boolean;
  currentDay?: { key: string; progress: number };
  graceDays?: ReadonlySet<string>;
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
  const poster = isPosterSet(content.set) ? sharePosters[content.set] : undefined;
  const abstract = content.set === 'abstract';
  const sketch = content.set === 'sketch';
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
    abstract
      ? abstractType.heavy
      : sketch
        ? undefined
        : { fontWeight: theme.type.heading.fontWeight },
  ];
  const labelStyle = [palette.value, palette.label];
  const headingStyle = palette.accent ? [palette.value, { color: palette.accent }] : palette.value;
  const metric = ({ label, value }: GridMetric) => (
    <View key={label} style={{ maxWidth: '100%' }}>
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
  );

  const readingGenres = content.topGenres ? (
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
  ) : null;
  const workoutMinutes = content.workouts?.length ? (
    <View style={{ gap: theme.space.xs, flexDirection: 'row', flexWrap: 'wrap' }}>
      {content.workouts.map((workout) => (
        <View
          key={workout.label}
          accessible
          accessibilityLabel={`${workout.label}, ${workout.value}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space.xs,
            marginEnd: theme.space.sm,
          }}
        >
          <SymbolView
            name={workout.icon}
            size={theme.sizes.iconSmall}
            tintColor={palette.value.color}
          />
          <GridSheetText
            outline={palette.outline}
            variant="bodyStrong"
            style={valueStyle}
            maxFontSizeMultiplier={1}
          >
            {workout.value}
          </GridSheetText>
        </View>
      ))}
    </View>
  ) : null;

  return (
    <>
      <View style={{ gap: theme.space.xxs, paddingTop: abstract || sketch ? theme.space.xxl : 0 }}>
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
            style={
              poster
                ? { color: poster.accent, fontFamily: poster.font }
                : abstract
                  ? valueStyle
                  : palette.value
            }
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
          width: '100%',
          ...(content.set === 'nocturno'
            ? { borderColor: poster?.detail, borderWidth: 1, borderRadius: theme.radii.md }
            : {}),
          ...(content.set === 'editorial'
            ? { borderTopColor: poster?.detail, borderTopWidth: 1 }
            : {}),
        }}
      >
        {gridFrame.height > 0 && sketch ? (
          <SketchShareGrid
            cells={content.cells}
            columns={grid.columns}
            size={grid.cellSize}
            gap={grid.gap}
            ink={palette.value.color}
            accent={palette.accent}
          />
        ) : gridFrame.height > 0 && poster ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              width: grid.columns * grid.cellSize + (grid.columns - 1) * grid.gap,
              gap: grid.gap,
            }}
          >
            {content.cells.map((cell) => {
              const marks = posterCellMarks(cell.status, content.todayHasActivity ?? false);
              const radius = content.set === 'impacto' ? 4 : content.set === 'editorial' ? 0 : 1;
              return (
                <Svg
                  key={cell.dayKey}
                  width={grid.cellSize}
                  height={grid.cellSize}
                  viewBox="0 0 12 12"
                >
                  <Rect
                    x={0.6}
                    y={0.6}
                    width={10.8}
                    height={10.8}
                    rx={radius}
                    stroke={poster.ink}
                    fill={marks.full ? poster.ink : 'none'}
                  />
                  {marks.half && <Path d="M2 2H10L2 10Z" fill={poster.ink} />}
                  {marks.cross && <Path d="M3 3L9 9M9 3L3 9" stroke={poster.ink} />}
                  {marks.dot && (
                    <Circle
                      cx={marks.half ? 8 : 6}
                      cy={marks.half ? 8 : 6}
                      r={1.6}
                      fill={poster.ink}
                    />
                  )}
                </Svg>
              );
            })}
          </View>
        ) : gridFrame.height > 0 ? (
          <HeatmapGrid
            cells={content.cells}
            columns={grid.columns}
            cellSize={grid.cellSize}
            cellGap={grid.gap}
            accessibilityLabel=""
            cellColors={palette.cellColors}
            slanted={content.set === 'original'}
            currentDay={content.currentDay}
            graceDays={content.graceDays}
            outlineInk={palette.markOutline}
            monochromeInk={
              abstract || (content.set === 'original' && isGridOverlay(content.design))
                ? palette.value.color
                : undefined
            }
          />
        ) : null}
      </View>
      {content.water || content.pages || content.topGenres || content.workouts?.length ? (
        <View
          style={{
            gap: theme.space.xs,
            ...(content.set === 'impacto'
              ? {
                  backgroundColor: poster?.detail,
                  padding: theme.space.sm,
                  borderRadius: theme.radii.sm,
                }
              : {}),
          }}
        >
          {sketch ? (
            <>
              {workoutMinutes}
              {content.pages ? metric(content.pages) : null}
              {readingGenres}
              {content.water ? metric(content.water) : null}
            </>
          ) : (
            <>
              {content.water || content.pages ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.space.xl }}>
                  {content.water ? metric(content.water) : null}
                  {content.pages ? metric(content.pages) : null}
                </View>
              ) : null}
              {readingGenres}
              {workoutMinutes}
            </>
          )}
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
