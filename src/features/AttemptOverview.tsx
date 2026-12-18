import { View } from 'react-native';

import { Card, HeatmapGrid, HeatmapLegend, Row, Stat, Text } from '@/components';
import type { AttemptEvaluation, DayStatus } from '@/engine/types';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

export function heatmapSummary(
  evaluation: AttemptEvaluation,
  t: ReturnType<typeof useI18n>['t'],
): string {
  const counts: Record<DayStatus, number> = {
    complete: 0,
    partial: 0,
    missed: 0,
    today: 0,
    upcoming: 0,
  };
  for (const c of evaluation.timeline) counts[c.status] += 1;
  return t('heatmap.a11y', {
    complete: counts.complete,
    partial: counts.partial,
    missed: counts.missed,
    upcoming: counts.upcoming + counts.today,
  });
}

/** Heatmap plus the headline numbers for an attempt (active or archived). */
export function AttemptOverview({ evaluation }: { evaluation: AttemptEvaluation }) {
  const { t } = useI18n();
  const theme = useTheme();
  const today = evaluation.today;
  const graceDays = new Set(
    evaluation.days.filter((day) => day.outcome === 'grace').map((day) => day.dayKey),
  );
  const gridLabel = [
    heatmapSummary(evaluation, t),
    today &&
      t('today.ringLabel', {
        day: today.dayNumber,
        duration: evaluation.durationDays,
        done: today.completedRequired,
        total: today.requiredCount,
      }),
    graceDays.size > 0 &&
      t('progress.graceUsed', {
        used: evaluation.missesUsed,
        allowed: evaluation.missesAllowed,
      }),
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <>
      <View style={{ gap: theme.space.md }}>
        <Row
          gap="sm"
          style={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline' }}
        >
          <Text variant="heading">
            {t('progress.dayCount', {
              done: evaluation.creditedDays,
              total: evaluation.durationDays,
            })}
          </Text>
          <Text variant="caption" color="textMuted">
            {t('progress.daysLeft')} · {evaluation.remainingDays}
          </Text>
        </Row>
        <HeatmapGrid
          cells={evaluation.timeline}
          columns={15}
          accessibilityLabel={gridLabel}
          slanted
          graceDays={graceDays}
          currentDay={
            today
              ? {
                  key: today.dayKey,
                  progress: today.completedRequired / Math.max(1, today.requiredCount),
                }
              : undefined
          }
        />
        <HeatmapLegend
          slanted
          labels={{
            complete: t('heatmap.complete'),
            partial: t('heatmap.partial'),
            missed: t('heatmap.missed'),
            upcoming: t('heatmap.upcoming'),
            ...(today ? { today: t('heatmap.today') } : {}),
            ...(graceDays.size > 0 ? { grace: t('progress.dayGrace') } : {}),
          }}
        />
      </View>
      <Card>
        <View style={{ gap: theme.space.lg }}>
          <Row gap="lg">
            <Stat value={String(evaluation.currentStreak)} label={t('progress.currentStreak')} />
            <Stat value={String(evaluation.bestStreak)} label={t('progress.bestStreak')} />
          </Row>
          {evaluation.missesAllowed > 0 ? (
            <Text variant="caption" color="textMuted">
              {t('progress.graceUsed', {
                used: evaluation.missesUsed,
                allowed: evaluation.missesAllowed,
              })}
            </Text>
          ) : null}
        </View>
      </Card>
    </>
  );
}
