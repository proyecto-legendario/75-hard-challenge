import { View } from 'react-native';

import type { AttemptInsights } from '@/features/attemptInsights';
import { exerciseIcons, type topExercise } from '@/features/exerciseLog';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

import { Card } from './Card';
import { Icon } from './Icon';
import { Row, Section } from './Layout';
import { Text } from './Text';

export function AttemptInsightsSection({
  insights,
  exercise,
  variant = 'history',
}: {
  insights: AttemptInsights;
  exercise: ReturnType<typeof topExercise>;
  variant?: 'history' | 'progress';
}) {
  const { t, formatNumber } = useI18n();
  const theme = useTheme();
  const { averageWaterLiters, waterLoggedDays, totalPages, topGenres } = insights;
  const isProgress = variant === 'progress';
  const waterMetric = (
    <View style={{ gap: theme.space.xs }}>
      <Text variant="label" color="textMuted">
        {t('insights.waterAverage')}
      </Text>
      {averageWaterLiters === null ? (
        <Text variant="callout" color="textMuted">
          {t('insights.noWater')}
        </Text>
      ) : (
        <>
          <Text variant="body">
            {t('insights.waterValue', { liters: formatNumber(averageWaterLiters) })}
          </Text>
          <Text variant="caption" color="textMuted">
            {t('insights.waterDays', { count: formatNumber(waterLoggedDays) })}
          </Text>
        </>
      )}
    </View>
  );
  return (
    <Section title={t('insights.title')}>
      <Card>
        <View style={{ gap: theme.space.lg }}>
          {!isProgress && waterMetric}
          {exercise.length > 0 ? (
            <View style={{ gap: theme.space.xs }}>
              {isProgress ? (
                <Text variant="label" color="textMuted">
                  {t('insights.topExercises')}
                </Text>
              ) : null}
              <Row gap="md">
                {exercise.map(({ activity, minutes }) => (
                  <View
                    key={activity}
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={`${t(`exercise.${activity}`)}, ${t('exercise.minutes', {
                      minutes: formatNumber(minutes),
                    })}`}
                  >
                    <Icon name={exerciseIcons[activity]} />
                  </View>
                ))}
              </Row>
            </View>
          ) : null}
          <View style={{ gap: theme.space.xs }}>
            <Text variant="label" color="textMuted">
              {t('insights.topGenres')}
            </Text>
            {topGenres.map(({ genre, count }) => (
              <Row key={genre} gap="md">
                <Text variant="body" style={{ flex: 1 }}>
                  {genre}
                </Text>
                <Text variant="caption" color="textMuted">
                  {t('insights.genreCount', { count: formatNumber(count) })}
                </Text>
              </Row>
            ))}
            {topGenres.length > 0 && totalPages !== null ? (
              <Text variant="callout">
                {t('insights.totalPages')}: {formatNumber(totalPages)}
              </Text>
            ) : null}
            {topGenres.length === 0 ? (
              <Text variant="callout" color="textMuted">
                {t('insights.noReading')}
              </Text>
            ) : null}
          </View>
          {isProgress && waterMetric}
        </View>
      </Card>
    </Section>
  );
}
