import { router } from 'expo-router';
import { Alert } from 'react-native';

import { Button, EmptyState, Screen, ScreenTitle, Section, Text } from '@/components';
import type { ExerciseRecord } from '@/data/repositories';
import { compareDayKeys } from '@/engine/dayKey';
import { ExerciseRows } from '@/features/ExerciseDay';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

export default function ExerciseHistory() {
  const { t, formatDay, formatNumber } = useI18n();
  const entries = useAppStore((s) => s.exerciseEntries);
  const connected = useAppStore((s) => s.settings.healthEnabled);
  const syncing = useAppStore((s) => s.healthSyncing);
  const syncHealth = useAppStore((s) => s.syncHealth);
  const days = new Map<string, ExerciseRecord[]>();
  for (const entry of entries) {
    const group = days.get(entry.dayKey);
    if (group) group.push(entry);
    else days.set(entry.dayKey, [entry]);
  }

  const refreshHistory = async () => {
    try {
      await syncHealth(true);
      if (!useAppStore.getState().exerciseEntries.some((entry) => entry.healthId)) {
        Alert.alert(t('health.title'), t('exercise.noHealthEntries'));
      }
    } catch {
      Alert.alert(t('error.title'), t('exercise.refreshFailed'));
    }
  };

  return (
    <Screen
      edgeTop
      refreshing={syncing}
      onRefresh={connected ? () => void syncHealth() : undefined}
    >
      <ScreenTitle title={t('exercise.title')} />
      <Button
        label={t('exercise.widgetAdd')}
        icon="plus"
        onPress={() => router.push('/exercise/add')}
      />
      {connected ? (
        <Button
          label={t('exercise.refresh')}
          icon="arrow.clockwise"
          variant="secondary"
          loading={syncing}
          onPress={() => void refreshHistory()}
        />
      ) : (
        <Button
          label={t('health.title')}
          icon="heart"
          variant="secondary"
          onPress={() => router.push('/settings/health')}
        />
      )}
      {days.size === 0 ? (
        <EmptyState icon="figure.mixed.cardio" title={t('exercise.empty')} />
      ) : null}
      {Array.from(days)
        .sort(([a], [b]) => compareDayKeys(b, a))
        .map(([dayKey, dayEntries]) => (
          <Section key={dayKey} title={formatDay(dayKey, 'full')}>
            <Text variant="caption" color="textMuted">
              {t('exercise.total', {
                minutes: formatNumber(dayEntries.reduce((sum, entry) => sum + entry.minutes, 0)),
              })}
            </Text>
            <ExerciseRows entries={dayEntries} />
          </Section>
        ))}
    </Screen>
  );
}
