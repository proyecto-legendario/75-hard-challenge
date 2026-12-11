import { View } from 'react-native';

import type { AttemptInsights } from '@/features/attemptInsights';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

import { Card } from './Card';
import { Row, Section } from './Layout';
import { Text } from './Text';

export function AttemptInsightsSection({ insights }: { insights: AttemptInsights }) {
  const { t, formatNumber } = useI18n();
  const theme = useTheme();
  const { averageWaterLiters, waterLoggedDays, totalPages, topGenres } = insights;
  return (
    <Section title={t('insights.title')}>
      <Card>
        <View style={{ gap: theme.space.lg }}>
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
                {t('insights.totalPages', { pages: formatNumber(totalPages) })}
              </Text>
            ) : null}
            {topGenres.length === 0 ? (
              <Text variant="callout" color="textMuted">
                {t('insights.noReading')}
              </Text>
            ) : null}
          </View>
        </View>
      </Card>
    </Section>
  );
}
