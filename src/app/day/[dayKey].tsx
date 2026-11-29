import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Banner, Card, EmptyState, Screen, Text } from '@/components';
import { compareDayKeys, isDayKey } from '@/engine/dayKey';
import { DayChecklist } from '@/features/DayChecklist';
import { useI18n } from '@/i18n';
import { useAppStore, useUnlocked } from '@/state/appStore';
import { useTheme } from '@/theme';

/** A past day of the active attempt. Editable, so a forgotten log can be backfilled. */
export default function DayDetail() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { dayKey } = useLocalSearchParams<{ dayKey: string }>();
  const attempt = useAppStore((s) => s.attempt);
  const evaluation = useAppStore((s) => s.evaluation);
  const logs = useAppStore((s) => s.logs);
  const note = useAppStore((s) => s.notes.find((n) => n.dayKey === dayKey)?.text);
  const unlocked = useUnlocked('checkIn');

  const day = evaluation?.days.find((d) => d.dayKey === dayKey) ?? null;
  const valid = attempt && evaluation && isDayKey(dayKey) && day;

  return (
    <>
      <Stack.Screen options={{ title: isDayKey(dayKey) ? i18n.formatDay(dayKey, 'long') : '' }} />
      {!valid ? (
        <Screen>
          <EmptyState icon="calendar.badge.exclamationmark" title={t('day.notInAttempt')} />
        </Screen>
      ) : (
        <Screen>
          <Card>
            <View style={{ gap: theme.space.xs }}>
              <Text variant="label" color="textMuted">
                {t('progress.dayRow', { day: day.dayNumber, date: i18n.formatDay(day.dayKey) })}
              </Text>
              <Text variant="heading">
                {day.passed ? t('day.passed') : day.isToday ? t('day.open') : t('day.notPassed')}
              </Text>
              <Text variant="caption" color="textMuted">
                {t('day.tasksDone', { done: day.completedRequired, total: day.requiredCount })}
              </Text>
            </View>
          </Card>
          {!day.isToday && compareDayKeys(day.dayKey, evaluation.todayKey) < 0 ? (
            <Banner icon="pencil" title={t('day.backfillTitle')} body={t('day.backfillBody')} />
          ) : null}
          <DayChecklist
            tasks={attempt.definition.tasks}
            day={day}
            logs={logs}
            editable={unlocked}
          />
          {note ? (
            <Card>
              <View style={{ gap: theme.space.xs }}>
                <Text variant="label" color="textMuted">
                  {t('today.noteLabel')}
                </Text>
                <Text variant="body">{note}</Text>
              </View>
            </Card>
          ) : null}
        </Screen>
      )}
    </>
  );
}
