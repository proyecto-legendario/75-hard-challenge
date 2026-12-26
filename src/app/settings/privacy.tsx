import { Alert, Linking, View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components';
import { APP_CONFIG } from '@/config/app';
import { useI18n, type MessageKey } from '@/i18n';
import { useTheme } from '@/theme';

const POINTS: MessageKey[] = ['privacy.p1', 'privacy.p2', 'privacy.p3', 'privacy.p4', 'privacy.p6'];

export default function Privacy() {
  const { locale, t } = useI18n();
  const policyUrl = APP_CONFIG.privacyPolicy[locale];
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
      <Button
        label={t('privacy.openPolicy')}
        variant="secondary"
        onPress={() => {
          void Linking.openURL(policyUrl).catch(() => Alert.alert(t('privacy.title'), policyUrl));
        }}
        block
      />
    </Screen>
  );
}
