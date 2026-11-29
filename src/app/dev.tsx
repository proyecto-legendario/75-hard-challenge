import { router } from 'expo-router';
import { Alert, View } from 'react-native';

import { Button, Card, EmptyState, Row, Screen, Section, Text } from '@/components';
import { useI18n } from '@/i18n';
import { DEV_TOOLS_ENABLED, now } from '@/services/clock';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** DEV BUILDS ONLY. Not reachable (and every action no-ops) in production builds. */
export default function DevTools() {
  const { t } = useI18n();
  const theme = useTheme();
  const settings = useAppStore((s) => s.settings);
  const entitlement = useAppStore((s) => s.entitlement);
  const evaluation = useAppStore((s) => s.evaluation);
  const devSetTimeOffset = useAppStore((s) => s.devSetTimeOffset);
  const devExpireTrial = useAppStore((s) => s.devExpireTrial);
  const devResetTrial = useAppStore((s) => s.devResetTrial);
  const devResetAll = useAppStore((s) => s.devResetAll);
  const devSeedDemo = useAppStore((s) => s.devSeedDemo);

  if (!DEV_TOOLS_ENABLED) {
    return (
      <Screen>
        <EmptyState icon="lock.fill" title={t('dev.disabled')} />
      </Screen>
    );
  }

  const shift = (ms: number) => void devSetTimeOffset(settings.devTimeOffsetMs + ms);

  return (
    <Screen>
      <Card tone="dangerMuted">
        <Text variant="callout">{t('dev.warning')}</Text>
      </Card>
      <Section title={t('dev.clock')}>
        <Card>
          <View style={{ gap: theme.space.md }}>
            <Text variant="callout" selectable>
              {now().toString()}
            </Text>
            <Text variant="caption" color="textMuted" selectable>
              {t('dev.state', {
                today: evaluation?.todayKey ?? '—',
                status: evaluation?.status ?? '—',
                entitlement: entitlement.kind,
              })}
            </Text>
            <Row gap="sm" style={{ flexWrap: 'wrap' }}>
              <Button size="small" variant="secondary" label="−1d" onPress={() => shift(-DAY)} />
              <Button size="small" variant="secondary" label="+1h" onPress={() => shift(HOUR)} />
              <Button size="small" variant="secondary" label="+1d" onPress={() => shift(DAY)} />
              <Button size="small" variant="secondary" label="+3d" onPress={() => shift(3 * DAY)} />
              <Button
                size="small"
                label={t('dev.resetClock')}
                onPress={() => void devSetTimeOffset(0)}
              />
            </Row>
          </View>
        </Card>
      </Section>
      <Section title={t('dev.trial')}>
        <Button
          label={t('dev.expireTrial')}
          variant="secondary"
          onPress={() => void devExpireTrial()}
          block
        />
        <Button
          label={t('dev.resetTrial')}
          variant="secondary"
          onPress={() => void devResetTrial()}
          block
        />
      </Section>
      <Section title={t('dev.data')}>
        <Button
          label={t('dev.seed')}
          variant="secondary"
          onPress={() => void devSeedDemo()}
          block
        />
        <Button
          label={t('dev.resetAll')}
          variant="danger"
          block
          onPress={() =>
            Alert.alert(t('dev.resetAll'), t('dev.resetAllBody'), [
              { text: t('common.cancel'), style: 'cancel' },
              {
                text: t('common.delete'),
                style: 'destructive',
                onPress: () => void devResetAll().then(() => router.replace('/')),
              },
            ])
          }
        />
      </Section>
    </Screen>
  );
}
