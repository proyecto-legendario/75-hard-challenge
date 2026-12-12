import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, EmptyState, LoadingState, Screen, Text } from '@/components';
import { AttemptInsightsSection } from '@/components/AttemptInsightsSection';
import { calculateAttemptInsights } from '@/features/attemptInsights';
import { topExercise } from '@/features/exerciseLog';
import { AttemptOverview } from '@/features/AttemptOverview';
import { isUnlocked } from '@/entitlement/machine';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

/** Read-only view of any attempt. Always available. */
export default function AttemptDetail() {
  const i18n = useI18n();
  const { t } = i18n;
  const gridUnlocked = useAppStore((s) => isUnlocked(s.entitlement, 'share'));
  const { id } = useLocalSearchParams<{ id: string }>();
  const loadAttemptDetail = useAppStore((s) => s.loadAttemptDetail);
  const materials = useAppStore((s) => s.materials);
  const exerciseEntries = useAppStore((s) => s.exerciseEntries);
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'missing' }
    | { kind: 'ready'; detail: NonNullable<Awaited<ReturnType<typeof loadAttemptDetail>>> }
  >({ kind: 'loading' });

  useEffect(() => {
    let alive = true;
    loadAttemptDetail(id)
      .then((d) => alive && setState(d ? { kind: 'ready', detail: d } : { kind: 'missing' }))
      .catch(() => alive && setState({ kind: 'missing' }));
    return () => {
      alive = false;
    };
  }, [id, loadAttemptDetail]);

  if (state.kind === 'loading') return <LoadingState label={t('common.loading')} />;
  if (state.kind === 'missing') {
    return (
      <Screen>
        <EmptyState icon="questionmark.folder" title={t('error.notFound')} />
      </Screen>
    );
  }
  const { attempt, evaluation, logs } = state.detail;
  const end = attempt.endedDayKey
    ? i18n.formatDay(attempt.endedDayKey, 'full')
    : t('attempts.ongoing');
  return (
    <>
      <Stack.Screen
        options={{
          title: t('attempts.row', {
            number: attempt.attemptNumber,
            name: i18n.localize(attempt.definition.name),
          }),
        }}
      />
      <Screen>
        <Text variant="callout" color="textMuted">
          {t('attempts.range', { from: i18n.formatDay(attempt.startDayKey, 'full'), to: end })} ·{' '}
          {i18n.localize(attempt.difficulty.name)}
        </Text>
        <AttemptOverview evaluation={evaluation} />
        <AttemptInsightsSection
          insights={calculateAttemptInsights(attempt, evaluation, logs, materials)}
          exercise={topExercise(exerciseEntries, evaluation, attempt.endedDayKey)}
        />
        <Button
          label={t(gridUnlocked ? 'progress.shareGrid' : 'progress.unlockGridShare')}
          icon="square.and.arrow.up"
          variant="secondary"
          block
          onPress={() =>
            router.push({ pathname: '/share', params: { kind: 'grid', attemptId: attempt.id } })
          }
        />
      </Screen>
    </>
  );
}
