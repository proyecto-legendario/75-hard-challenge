import { router } from 'expo-router';
import { View } from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  ListGroup,
  ListRow,
  Row,
  Screen,
  ScreenTitle,
  Section,
  Text,
} from '@/components';
import { AttemptInsightsSection } from '@/components/AttemptInsightsSection';
import type { DayEvaluation } from '@/engine/types';
import { calculateAttemptInsights } from '@/features/attemptInsights';
import { topExercise } from '@/features/exerciseLog';
import { AttemptOverview } from '@/features/AttemptOverview';
import { MILESTONES } from '@/features/milestones';
import { isUnlocked } from '@/entitlement/machine';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const RECENT_DAYS = 7;

export default function Progress() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const gridUnlocked = useAppStore((s) => isUnlocked(s.entitlement, 'share'));
  const attempt = useAppStore((s) => s.attempt);
  const attempts = useAppStore((s) => s.attempts);
  const evaluation = useAppStore((s) => s.evaluation);
  const logs = useAppStore((s) => s.logs);
  const materials = useAppStore((s) => s.materials);
  const exerciseEntries = useAppStore((s) => s.exerciseEntries);

  if (!attempt || !evaluation) {
    return (
      <Screen edgeTop>
        <ScreenTitle title={t('tabs.progress')} />
        <EmptyState
          icon="square.grid.3x3"
          title={t('progress.emptyTitle')}
          body={t('progress.emptyBody')}
          actionLabel={attempts.length > 0 ? t('progress.history') : undefined}
          onAction={attempts.length > 0 ? () => router.push('/attempts') : undefined}
        />
      </Screen>
    );
  }

  const closed = evaluation.days.filter((d) => !d.isToday);
  const recent = closed.slice(-RECENT_DAYS).reverse();
  const statusLabel = (d: DayEvaluation) =>
    d.outcome === 'grace'
      ? t('progress.dayGrace')
      : d.status === 'complete'
        ? t('heatmap.complete')
        : d.status === 'partial'
          ? t('heatmap.partial')
          : t('heatmap.missed');
  const reached = (m: number) => evaluation.creditedDays >= m;

  return (
    <Screen edgeTop>
      <ScreenTitle
        eyebrow={t('today.eyebrow', {
          name: i18n.localize(attempt.definition.name),
          number: attempt.attemptNumber,
        })}
        title={t('tabs.progress')}
      />
      <AttemptOverview evaluation={evaluation} />
      <AttemptInsightsSection
        variant="progress"
        insights={calculateAttemptInsights(attempt, evaluation, logs, materials)}
        exercise={topExercise(exerciseEntries, evaluation, attempt.endedDayKey)}
      />

      <Section title={t('progress.share')}>
        <Card>
          <View style={{ gap: theme.space.md }}>
            <Row gap="sm" style={{ flexWrap: 'wrap' }}>
              {MILESTONES.filter((m) => m <= evaluation.durationDays).map((m) => (
                <Button
                  key={m}
                  size="small"
                  variant={reached(m) ? 'primary' : 'secondary'}
                  disabled={!reached(m)}
                  label={t('progress.milestoneDay', { day: m })}
                  accessibilityHint={
                    reached(m) ? t('progress.milestoneHint') : t('progress.milestoneLocked')
                  }
                  onPress={() =>
                    router.push({
                      pathname: '/share',
                      params: { kind: 'milestone', day: String(m) },
                    })
                  }
                />
              ))}
            </Row>
            <Button
              label={t(gridUnlocked ? 'progress.shareGrid' : 'progress.unlockGridShare')}
              icon="square.and.arrow.up"
              variant="secondary"
              block
              onPress={() => router.push({ pathname: '/share', params: { kind: 'grid' } })}
            />
          </View>
        </Card>
      </Section>

      <Section title={t('progress.recentDays')}>
        {recent.length === 0 ? (
          <Text variant="callout" color="textMuted">
            {t('progress.noClosedDays')}
          </Text>
        ) : (
          <ListGroup>
            {recent.map((d) => (
              <ListRow
                key={d.dayKey}
                title={t('progress.dayRow', { day: d.dayNumber, date: i18n.formatDay(d.dayKey) })}
                value={`${statusLabel(d)} · ${d.completedRequired}/${d.requiredCount}`}
                onPress={() =>
                  router.push({ pathname: '/day/[dayKey]', params: { dayKey: d.dayKey } })
                }
              />
            ))}
          </ListGroup>
        )}
      </Section>

      <ListGroup>
        <ListRow
          icon="clock.arrow.circlepath"
          title={t('progress.history')}
          onPress={() => router.push('/attempts')}
        />
      </ListGroup>
    </Screen>
  );
}
