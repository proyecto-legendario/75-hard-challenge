import type { ComponentRef, ReactNode, Ref } from 'react';
import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import type { HeatmapCell } from '@/engine/types';
import { useTheme } from '@/theme';

import { HeatmapGrid } from './HeatmapGrid';
import { Text } from './Text';
import { Thumbnail } from './Thumbnail';
import { fitHeatmapCellSize } from './shareGridLayout';

/**
 * Fixed 4:5 card rendered to PNG for the share sheet (≈1080×1350 at 3×).
 * Colors come from the active theme, so cards match the app.
 */
export type ShareCardContent =
  | {
      kind: 'milestone';
      eyebrow: string;
      dayNumber: number;
      ofLabel: string;
      headline: string;
      cells: readonly HeatmapCell[];
      stats: { label: string; value: string }[];
    }
  | {
      kind: 'grid';
      eyebrow: string;
      title: string;
      cells: readonly HeatmapCell[];
      topGenres?: { label: string; items: string[] };
      stats: { label: string; value: string }[];
    }
  | { kind: 'photo'; eyebrow: string; title: string; uri: string }
  | {
      kind: 'compare';
      eyebrow: string;
      title: string;
      before: { uri: string; label: string };
      after: { uri: string; label: string };
    };

export function ShareCard({
  content,
  brand,
  accessibilityLabel,
  ref,
}: {
  content: ShareCardContent;
  brand: string;
  accessibilityLabel: string;
  ref?: Ref<ComponentRef<typeof View>>;
}) {
  const theme = useTheme();
  const width = theme.sizes.shareCardWidth;
  const height = theme.sizes.shareCardHeight;
  const pad = theme.space.xl;
  const inner = width - pad * 2;
  const [gridHeight, setGridHeight] = useState(0);

  const footer = (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text variant="label" color="textMuted" maxFontSizeMultiplier={1}>
        {brand}
      </Text>
      <View
        style={{
          width: theme.space.lg,
          height: theme.space.xs,
          backgroundColor: theme.colors.accent,
        }}
      />
    </View>
  );

  const stats = (items: { label: string; value: string }[]) => (
    <View style={{ flexDirection: 'row', gap: theme.space.lg }}>
      {items.map((s) => (
        <View key={s.label} style={{ gap: theme.space.xxs }}>
          <Text variant="numeric" maxFontSizeMultiplier={1}>
            {s.value}
          </Text>
          <Text variant="caption" color="textMuted" maxFontSizeMultiplier={1}>
            {s.label}
          </Text>
        </View>
      ))}
    </View>
  );

  let body: ReactNode;
  switch (content.kind) {
    case 'milestone':
      body = (
        <>
          <Text variant="label" color="accent" maxFontSizeMultiplier={1}>
            {content.eyebrow}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: theme.space.sm }}>
            <Text
              variant="display"
              maxFontSizeMultiplier={1}
              style={{ fontSize: theme.sizes.shareDisplay, lineHeight: theme.sizes.shareDisplay }}
            >
              {content.dayNumber}
            </Text>
            <Text
              variant="heading"
              color="textMuted"
              maxFontSizeMultiplier={1}
              style={{ paddingBottom: theme.space.md }}
            >
              {content.ofLabel}
            </Text>
          </View>
          <Text variant="heading" maxFontSizeMultiplier={1}>
            {content.headline}
          </Text>
          <View style={{ flex: 1 }} />
          <HeatmapGrid
            cells={content.cells}
            columns={15}
            cellSize={Math.floor((inner - 14 * theme.sizes.heatGap) / 15)}
            accessibilityLabel=""
          />
          {stats(content.stats)}
        </>
      );
      break;
    case 'grid':
      body = (
        <>
          <Text variant="label" color="accent" maxFontSizeMultiplier={1}>
            {content.eyebrow}
          </Text>
          <Text variant="title" maxFontSizeMultiplier={1}>
            {content.title}
          </Text>
          <View
            onLayout={(event: LayoutChangeEvent) => setGridHeight(event.nativeEvent.layout.height)}
            style={{ flex: 1, minHeight: 0, justifyContent: 'center', alignItems: 'center' }}
          >
            <HeatmapGrid
              cells={content.cells}
              columns={10}
              cellSize={fitHeatmapCellSize(
                gridHeight,
                content.cells.length,
                10,
                theme.sizes.heatGap,
              )}
              accessibilityLabel=""
            />
          </View>
          {content.topGenres && content.topGenres.items.length > 0 ? (
            <View style={{ gap: theme.space.xs }}>
              <Text variant="caption" color="textMuted" maxFontSizeMultiplier={1}>
                {content.topGenres.label}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.xs }}>
                {content.topGenres.items.map((genre) => (
                  <View
                    key={genre}
                    style={{
                      paddingHorizontal: theme.space.sm,
                      paddingVertical: theme.space.xxs,
                      borderRadius: theme.radii.pill,
                      backgroundColor: theme.colors.surfaceRaised,
                      borderWidth: theme.sizes.border,
                      borderColor: theme.colors.border,
                    }}
                  >
                    <Text variant="caption" maxFontSizeMultiplier={1}>
                      {genre}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          {stats(content.stats)}
        </>
      );
      break;
    case 'photo':
      body = (
        <>
          <View style={{ flex: 1, borderRadius: theme.radii.md, overflow: 'hidden' }}>
            <Thumbnail
              uri={content.uri}
              size={inner}
              aspect={inner / (height - pad * 2 - 96)}
              rounded={false}
            />
          </View>
          <View style={{ gap: theme.space.xxs }}>
            <Text variant="label" color="accent" maxFontSizeMultiplier={1}>
              {content.eyebrow}
            </Text>
            <Text variant="heading" maxFontSizeMultiplier={1}>
              {content.title}
            </Text>
          </View>
        </>
      );
      break;
    case 'compare': {
      const half = (inner - theme.space.sm) / 2;
      body = (
        <>
          <View style={{ gap: theme.space.xxs }}>
            <Text variant="label" color="accent" maxFontSizeMultiplier={1}>
              {content.eyebrow}
            </Text>
            <Text variant="heading" maxFontSizeMultiplier={1}>
              {content.title}
            </Text>
          </View>
          <View style={{ flex: 1, flexDirection: 'row', gap: theme.space.sm }}>
            {[content.before, content.after].map((side) => (
              <View key={side.label} style={{ flex: 1, gap: theme.space.xs }}>
                <Thumbnail uri={side.uri} size={half} aspect={3 / 4} rounded />
                <Text variant="label" color="textMuted" maxFontSizeMultiplier={1}>
                  {side.label}
                </Text>
              </View>
            ))}
          </View>
        </>
      );
      break;
    }
  }

  return (
    <View
      ref={ref}
      collapsable={false}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{
        width,
        height,
        padding: pad,
        gap: content.kind === 'grid' ? theme.space.sm : theme.space.md,
        backgroundColor: theme.colors.background,
        borderRadius: theme.radii.lg,
        overflow: 'hidden',
      }}
    >
      {body}
      {footer}
    </View>
  );
}
