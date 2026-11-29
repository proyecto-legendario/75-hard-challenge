import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Screen, Section, Text, Thumbnail } from '@/components';
import type { PhotoRecord } from '@/data/repositories';
import { diffDays } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { photoUri } from '@/services/photos';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

/** Before/after comparison. Defaults to the first and latest photo. */
export default function Compare() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const photos = useAppStore((s) => s.photos);
  const attempts = useAppStore((s) => s.attempts);
  const [beforeId, setBeforeId] = useState(photos[0]?.id);
  const [afterId, setAfterId] = useState(photos.at(-1)?.id);

  const dayOf = useMemo(() => {
    const starts = new Map(attempts.map((a) => [a.id, a.startDayKey]));
    return (p: PhotoRecord) => diffDays(starts.get(p.attemptId) ?? p.dayKey, p.dayKey) + 1;
  }, [attempts]);

  const before = photos.find((p) => p.id === beforeId);
  const after = photos.find((p) => p.id === afterId);
  if (photos.length < 2 || !before || !after) {
    return (
      <Screen>
        <EmptyState
          icon="rectangle.split.2x1"
          title={t('compare.emptyTitle')}
          body={t('compare.emptyBody')}
        />
      </Screen>
    );
  }

  const sideLabel = (p: PhotoRecord) =>
    t('photos.dayLabel', { day: dayOf(p), date: i18n.formatDay(p.dayKey) });
  const half = (width - theme.space.lg * 2 - theme.space.sm) / 2;

  const picker = (selected: string, onSelect: (id: string) => void, title: string) => (
    <Section title={title}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.space.sm }}
      >
        {photos.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: p.id === selected }}
            accessibilityLabel={sideLabel(p)}
            onPress={() => onSelect(p.id)}
            style={{
              borderWidth: theme.sizes.border,
              borderColor: p.id === selected ? theme.colors.accent : 'transparent',
              borderRadius: theme.radii.md + theme.sizes.border,
            }}
          >
            <Thumbnail uri={photoUri(p.fileName)} size={theme.sizes.thumb} />
          </Pressable>
        ))}
      </ScrollView>
    </Section>
  );

  const onShare = () =>
    router.push({
      pathname: '/share',
      params: { kind: 'compare', beforeId: before.id, afterId: after.id },
    });

  return (
    <Screen
      footer={
        <Button label={t('share.action')} icon="square.and.arrow.up" onPress={onShare} block />
      }
    >
      <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
        {[before, after].map((p, i) => (
          <View key={`${p.id}-${i}`} style={{ gap: theme.space.xs }}>
            <Thumbnail
              uri={photoUri(p.fileName)}
              size={half}
              aspect={3 / 4}
              accessibilityLabel={sideLabel(p)}
            />
            <Text variant="label" color="textMuted">
              {i === 0 ? t('compare.before') : t('compare.after')}
            </Text>
            <Text variant="caption" color="textMuted">
              {sideLabel(p)}
            </Text>
          </View>
        ))}
      </View>
      {picker(before.id, setBeforeId, t('compare.before'))}
      {picker(after.id, setAfterId, t('compare.after'))}
    </Screen>
  );
}
