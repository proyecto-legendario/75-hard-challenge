import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, Screen, Text } from '@/components';
import { addDays } from '@/engine/dayKey';
import { useActionFeedback } from '@/features/DayChecklist';
import { useGate } from '@/features/useGate';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

/**
 * Restart flow. Tone: factual and forward-looking. The attempt is archived,
 * never deleted, and a forgotten log can still be backfilled.
 */
export default function Restart() {
  const i18n = useI18n();
  const { t, tp } = i18n;
  const theme = useTheme();
  const gate = useGate();
  const feedback = useActionFeedback();
  const attempt = useAppStore((s) => s.attempt);
  const evaluation = useAppStore((s) => s.evaluation);
  const restartAfterFailure = useAppStore((s) => s.restartAfterFailure);

  if (!attempt || evaluation?.status !== 'failed' || !evaluation.failedOn) {
    return (
      <Screen>
        <EmptyState
          icon="checkmark.circle"
          title={t('restart.nothingTitle')}
          actionLabel={t('common.close')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const failedOn = evaluation.failedOn;
  const daysDone = failedOn.dayNumber - 1;
  const restart = (offset: 0 | 1) =>
    gate(
      'startAttempt',
      () =>
        void restartAfterFailure(addDays(evaluation.todayKey, offset)).then((r) => {
          feedback(r);
          if (r.ok) router.dismissTo('/today');
        }),
    );

  return (
    <Screen
      footer={
        <>
          <Button label={t('restart.startToday')} onPress={() => restart(0)} block />
          <Button
            label={t('restart.startTomorrow')}
            variant="secondary"
            onPress={() => restart(1)}
            block
          />
        </>
      }
    >
      <Text variant="label" color="accent">
        {t('restart.eyebrow', { number: attempt.attemptNumber })}
      </Text>
      <Text variant="title">{t('restart.title', { day: failedOn.dayNumber })}</Text>
      <Text variant="body" color="textMuted">
        {daysDone > 0 ? tp('restart.bodyProgress', daysDone) : t('restart.bodyFirstDay')}
      </Text>

      <Card>
        <View style={{ gap: theme.space.sm }}>
          <Text variant="bodyStrong">{t('restart.forgotTitle')}</Text>
          <Text variant="callout" color="textMuted">
            {t('restart.forgotBody', { date: i18n.formatDay(failedOn.dayKey, 'long') })}
          </Text>
          <Button
            label={t('restart.forgotAction')}
            variant="secondary"
            size="small"
            onPress={() =>
              router.push({ pathname: '/day/[dayKey]', params: { dayKey: failedOn.dayKey } })
            }
          />
        </View>
      </Card>

      <Card>
        <View style={{ gap: theme.space.sm }}>
          <Text variant="bodyStrong">{t('restart.adjustTitle')}</Text>
          <Text variant="callout" color="textMuted">
            {t('restart.adjustBody')}
          </Text>
          <Button
            label={t('restart.adjustAction')}
            variant="ghost"
            size="small"
            onPress={() => router.push('/challenges')}
          />
        </View>
      </Card>
    </Screen>
  );
}
