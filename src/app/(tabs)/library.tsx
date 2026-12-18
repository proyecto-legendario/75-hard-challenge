import * as Linking from 'expo-linking';
import { useMemo } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, EmptyState, Screen, ScreenTitle, Section, Text } from '@/components';
import { diffDays } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

export default function Library() {
  const i18n = useI18n();
  const { t } = i18n;
  const attempts = useAppStore((s) => s.attempts);
  const materials = useAppStore((s) => s.materials);

  const groups = useMemo(() => {
    return attempts
      .map((a) => ({
        attempt: a,
        items: materials
          .filter((m) => m.attemptId === a.id)
          .sort((x, y) => y.dayKey.localeCompare(x.dayKey) || y.createdAt - x.createdAt),
      }))
      .filter((g) => g.items.length > 0);
  }, [attempts, materials]);

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('error.title'), t('reading.openFailed'));
    }
  };

  return (
    <Screen edgeTop>
      <ScreenTitle title={t('tabs.library')} />
      {groups.length === 0 ? (
        <EmptyState
          icon="book.closed.fill"
          title={t('library.emptyTitle')}
          body={t('library.emptyBody')}
        />
      ) : (
        groups.map((g) => (
          <Section
            key={g.attempt.id}
            title={t('photos.attemptHeader', {
              number: g.attempt.attemptNumber,
              name: i18n.localize(g.attempt.definition.name),
            })}
          >
            <Card padding="none">
              {g.items.map((m, idx) => {
                const day = diffDays(g.attempt.startDayKey, m.dayKey) + 1;
                const dayLabel = t('progress.dayRow', {
                  day,
                  date: i18n.formatDay(m.dayKey),
                });
                const pagesLabel =
                  m.pages !== null
                    ? `${i18n.formatNumber(m.pages)} ${t('reading.pages').toLowerCase()}`
                    : null;
                const subtitle = [dayLabel, m.genre, pagesLabel].filter(Boolean).join(' · ');

                return (
                  <View key={m.id}>
                    {idx > 0 ? <View style={{ height: 1, opacity: 0.08 }} /> : null}
                    <View style={{ padding: 16, gap: 8 }}>
                      <Text variant="heading">{m.name}</Text>
                      <Text variant="caption" color="textMuted">
                        {subtitle}
                      </Text>
                      {m.summary ? <Text variant="body">{m.summary}</Text> : null}
                      {m.url ? (
                        <Button
                          label={t('reading.openLink')}
                          icon="arrow.up.right"
                          variant="secondary"
                          size="small"
                          onPress={() => void openLink(m.url!)}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </Card>
          </Section>
        ))
      )}
    </Screen>
  );
}
