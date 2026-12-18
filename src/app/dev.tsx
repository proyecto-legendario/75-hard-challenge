import { router } from 'expo-router';
import { Alert, View } from 'react-native';

import { Button, Card, EmptyState, Row, Screen, Section, Text } from '@/components';
import { useI18n } from '@/i18n';
import { DEV_TOOLS_ENABLED, now } from '@/services/clock';
import { dailyCheckInBridge } from '@/services/dailyCheckIn';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** DEV BUILDS ONLY. Not reachable (and every action no-ops) in production builds. */
export default function DevTools() {
  const { t, localize } = useI18n();
  const theme = useTheme();
  const settings = useAppStore((s) => s.settings);
  const entitlement = useAppStore((s) => s.entitlement);
  const counter = useAppStore((s) =>
    s.attempt?.definition.tasks.find((task) => task.type === 'counter'),
  );
  const evaluation = useAppStore((s) => s.evaluation);
  const devSetTimeOffset = useAppStore((s) => s.devSetTimeOffset);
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
      <Section title={t('dev.data')}>
        {counter && dailyCheckInBridge?.enqueueTestDraft && (
          <Button
            label={t('dev.checkInFixture')}
            variant="secondary"
            onPress={() =>
              void dailyCheckInBridge
                ?.enqueueTestDraft?.(localize(counter.title))
                .catch(() => Alert.alert(t('error.title'), t('error.generic')))
            }
            block
          />
        )}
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
