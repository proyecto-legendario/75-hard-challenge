import type { ComponentRef, ReactNode, Ref } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { gridShareMarkColors, useTheme } from '@/theme';

import {
  GridShareDesign,
  gridSharePalette,
  isGridOverlay,
  type GridShareContent,
} from './GridShareDesign';
import { GridShareMark } from './GridShareMark';
import { Text } from './Text';
import { Thumbnail } from './Thumbnail';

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
      stats: { label: string; value: string }[];
    }
  | GridShareContent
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
  onBackgroundLoad,
  onBackgroundError,
  ref,
}: {
  content: ShareCardContent;
  brand: string;
  accessibilityLabel: string;
  onBackgroundLoad?: () => void;
  onBackgroundError?: () => void;
  ref?: Ref<ComponentRef<typeof View>>;
}) {
  const theme = useTheme();
  const width = theme.sizes.shareCardWidth;
  const height = theme.sizes.shareCardHeight;
  const pad = content.kind === 'grid' ? theme.space.lg + theme.space.xs : theme.space.xl;
  const inner = width - pad * 2;
  const overlay = content.kind === 'grid' && isGridOverlay(content.design);
  const palette = content.kind === 'grid' ? gridSharePalette(theme, content.design) : undefined;

  const markInk =
    content.kind === 'grid' && content.design === 'classic'
      ? theme.colors.text
      : content.kind === 'grid' && content.design === 'overlayBlack'
        ? gridShareMarkColors.black
        : gridShareMarkColors.white;

  const footer = (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: content.kind === 'grid' ? 'auto' : undefined,
      }}
    >
      <Text
        variant="label"
        color="textMuted"
        maxFontSizeMultiplier={1}
        style={palette ? [palette.value, palette.label] : undefined}
      >
        {brand}
      </Text>
      {content.kind === 'grid' && content.set === 'abstract' ? (
        <GridShareMark ink={markInk} tile={content.design === 'recap'} />
      ) : (
        <View
          style={{
            width: theme.space.lg,
            height: theme.space.xs,
            backgroundColor: theme.colors.accent,
          }}
        />
      )}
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
          {stats(content.stats)}
        </>
      );
      break;
    case 'grid':
      body = <GridShareDesign content={content} />;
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
        gap: content.kind === 'grid' ? theme.space.xs : theme.space.md,
        backgroundColor: palette?.background ?? theme.colors.background,
        borderRadius: overlay ? 0 : theme.radii.lg,
        overflow: 'hidden',
      }}
    >
      {overlay && content.photoUri ? (
        <Image
          key={content.photoUri}
          source={{ uri: content.photoUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onLoad={onBackgroundLoad}
          onError={onBackgroundError}
        />
      ) : null}
      {body}
      {footer}
    </View>
  );
}
