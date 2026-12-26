import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { Banner, Button, Card, Icon, ListGroup, ListRow, Screen, Text } from '@/components';
import { useI18n } from '@/i18n';
import { appleHealthProvider } from '@/services/health/appleHealth';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

export default function HealthSettings() {
  const { t } = useI18n();
  const theme = useTheme();
  const enabled = useAppStore((s) => s.settings.healthEnabled);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const syncHealth = useAppStore((s) => s.syncHealth);
  const syncing = useAppStore((s) => s.healthSyncing);
  const bound = useAppStore((s) => s.attempt?.definition.tasks.filter((x) => x.health).length ?? 0);
  const [requesting, setRequesting] = useState(false);
  const [requestFailed, setRequestFailed] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    void appleHealthProvider.isAvailable().then(setAvailable);
  }, []);

  const toggle = async (next: boolean) => {
    if (requesting) return;
    if (next) {
      setRequestFailed(false);
      setRequesting(true);
      const completed = await appleHealthProvider.requestPermission();
      setRequesting(false);
      if (!completed) {
        setRequestFailed(true);
        return;
      }
    }
    await updateSettings({ healthEnabled: next });
    if (next) await syncHealth();
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: theme.space.sm, paddingVertical: theme.space.md }}>
        <Icon name="heart.fill" color="accent" size={theme.sizes.icon * 2} />
        <Text variant="heading" align="center">
          {t('health.heading')}
        </Text>
      </View>
      <Card>
        <View style={{ gap: theme.space.sm }}>
          <Text variant="body">{t('health.what')}</Text>
          <Text variant="callout" color="textMuted">
            {t('health.how')}
          </Text>
          <Text variant="callout" color="textMuted">
            {t('health.override')}
          </Text>
          <Text variant="callout" color="textMuted">
            {t('health.privacy')}
          </Text>
        </View>
      </Card>
      {available === false ? (
        <Banner icon="exclamationmark.triangle" title={t('health.unavailable')} tone="warning" />
      ) : null}
      {requestFailed ? (
        <Banner
          icon="exclamationmark.triangle"
          title={t('health.requestFailed')}
          tone="warning"
          actionLabel={t('common.retry')}
          onAction={() => void toggle(true)}
        />
      ) : null}
      <ListGroup>
        <ListRow
          title={t('health.toggle')}
          subtitle={
            bound === 0 ? t('health.noBoundTasks') : t('health.boundTasks', { count: bound })
          }
          toggle={{
            value: enabled,
            onChange: (v) => void toggle(v),
            disabled: available === false || requesting,
          }}
        />
      </ListGroup>
      {enabled ? (
        <Button
          label={t('health.syncNow')}
          variant="secondary"
          loading={syncing}
          onPress={() => void syncHealth()}
          block
        />
      ) : null}
      <Text variant="caption" color="textMuted">
        {t('health.permissionNote')}
      </Text>
      <Button
        label={t('reminders.openSettings')}
        variant="ghost"
        size="small"
        onPress={() => void Linking.openSettings()}
      />
    </Screen>
  );
}
