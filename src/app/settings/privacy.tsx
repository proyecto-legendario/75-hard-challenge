import { View } from 'react-native';

import { Card, Screen, Section, Text } from '@/components';
import { useI18n, type MessageKey } from '@/i18n';
import { useTheme } from '@/theme';

const POINTS: MessageKey[] = [
  'privacy.p1',
  'privacy.p2',
  'privacy.p3',
  'privacy.p4',
  'privacy.p5',
  'privacy.p6',
];

export default function Privacy() {
  const { t } = useI18n();
  const theme = useTheme();
  return (
    <Screen>
      <Text variant="heading">{t('privacy.heading')}</Text>
      <Card>
        <View style={{ gap: theme.space.md }}>
          {POINTS.map((k) => (
            <Text key={k} variant="callout">
              {t(k)}
            </Text>
          ))}
        </View>
      </Card>
      <Section title={t('privacy.termsTitle')}>
        <Card>
          <Text variant="callout" color="textMuted">
            {t('privacy.terms')}
          </Text>
        </Card>
      </Section>
    </Screen>
  );
}
