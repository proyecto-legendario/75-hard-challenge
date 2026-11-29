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
  return (
    <>
      <Card>
        <View style={{ gap: theme.space.md }}>
          <HeatmapGrid
            cells={evaluation.timeline}
            columns={15}
            accessibilityLabel={heatmapSummary(evaluation, t)}
          />
          <HeatmapLegend
            labels={{
              complete: t('heatmap.complete'),
              partial: t('heatmap.partial'),
              missed: t('heatmap.missed'),
              upcoming: t('heatmap.upcoming'),
            }}
          />
        </View>
      </Card>
      <Card>
        <View style={{ gap: theme.space.lg }}>
          <Row gap="lg">
            <Stat value={String(evaluation.creditedDays)} label={t('progress.daysDone')} />
            <Stat value={String(evaluation.remainingDays)} label={t('progress.daysLeft')} />
          </Row>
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
