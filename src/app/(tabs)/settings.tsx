import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ListGroup, ListRow, Screen, ScreenTitle, Section, Text } from '@/components';
import { formatDayEnd, logicalDayKey } from '@/engine/dayKey';
import { useBackupActions } from '@/features/useBackupActions';
import { useI18n } from '@/i18n';
import { DEV_TOOLS_ENABLED } from '@/services/clock';
import { useAppStore } from '@/state/appStore';

export default function Settings() {
  const i18n = useI18n();
  const { t } = i18n;
  const entitlement = useAppStore((s) => s.entitlement);
  const attempt = useAppStore((s) => s.attempt);
  const settings = useAppStore((s) => s.settings);
  const restore = useAppStore((s) => s.restorePurchases);
  const abandonAttempt = useAppStore((s) => s.abandonAttempt);
  const backup = useBackupActions();

  const status = entitlement.kind === 'purchased' ? t('settings.unlocked') : t('settings.free');

  const onRestore = async () => {
    const owned = await restore();
    Alert.alert(
      owned ? t('paywall.restoredTitle') : t('paywall.notFoundTitle'),
      owned ? t('paywall.restoredBody') : t('paywall.notFoundBody'),
    );
  };

  const onEnd = () =>
    Alert.alert(t('settings.endTitle'), t('settings.endBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.endConfirm'),
        style: 'destructive',
        onPress: () => void abandonAttempt(),
      },
    ]);

  return (
    <Screen edgeTop>
      <ScreenTitle title={t('tabs.settings')} />

      <Section title={t('settings.purchase')}>
        <ListGroup>
          <ListRow
            icon={entitlement.kind === 'purchased' ? 'checkmark.seal.fill' : 'lock.open'}
            iconColor="accent"
            title={t('settings.lifetime')}
            value={status}
            onPress={
              entitlement.kind === 'purchased'
                ? undefined
                : () => router.push({ pathname: '/paywall', params: { reason: 'settings' } })
            }
          />
          <ListRow
            icon="arrow.clockwise"
            title={t('paywall.restore')}
            onPress={() => void onRestore()}
          />
        </ListGroup>
      </Section>

      <Section title={t('settings.challenge')}>
        <ListGroup>
          <ListRow
            icon="flag.fill"
            title={t('settings.challenges')}
            value={attempt ? i18n.localize(attempt.definition.name) : undefined}
            onPress={() => router.push('/challenges')}
          />
          <ListRow
            icon="clock.arrow.circlepath"
            title={t('progress.history')}
            onPress={() => router.push('/attempts')}
          />
          {attempt ? (
            <ListRow
              icon="stop.circle"
              title={t('settings.endAttempt')}
              destructive
              onPress={onEnd}
            />
          ) : null}
        </ListGroup>
      </Section>

      <Section title={t('settings.day')}>
        <ListGroup>
          <ListRow
            icon="moon.fill"
            title={t('dayEnd.title')}
            value={i18n.formatMinutes(settings.dayEndMinutes)}
            onPress={() => router.push('/settings/day-end')}
          />
          <ListRow
            icon="bell.fill"
            title={t('reminders.title')}
            onPress={() => router.push('/settings/reminders')}
          />
          <ListRow
            icon="heart.fill"
            title={t('health.title')}
            value={settings.healthEnabled ? t('common.on') : t('common.off')}
            onPress={() => router.push('/settings/health')}
          />
        </ListGroup>
      </Section>

      <Section title={t('settings.data')}>
        <ListGroup>
          <ListRow
            icon="square.and.arrow.up"
            title={t('backup.backUp')}
            subtitle={
              settings.lastBackupAt
                ? t('backup.lastBackup', {
                    date: i18n.formatDay(logicalDayKey(new Date(settings.lastBackupAt), 0), 'full'),
                  })
                : t('backup.never')
            }
            onPress={() => void backup.backUp()}
          />
          <ListRow
            icon="arrow.down.doc"
            title={t('backup.restore')}
            onPress={() => void backup.restore()}
          />
        </ListGroup>
        <Text variant="caption" color="textMuted">
          {t('backup.footer')}
        </Text>
      </Section>

      <Section title={t('settings.app')}>
        <ListGroup>
          <ListRow
            icon="paintbrush.fill"
            title={t('appearance.title')}
            onPress={() => router.push('/settings/appearance')}
          />
          <ListRow
            icon="hand.raised.fill"
            title={t('privacy.title')}
            onPress={() => router.push('/settings/privacy')}
          />
          {DEV_TOOLS_ENABLED ? (
            <ListRow
              icon="hammer.fill"
              title={t('dev.title')}
              onPress={() => router.push('/dev')}
            />
          ) : null}
        </ListGroup>
      </Section>

      <Text variant="caption" color="textSubtle" align="center">
        {t('settings.version', {
          version: Constants.expoConfig?.version ?? '',
          dayEnd: formatDayEnd(settings.dayEndMinutes),
        })}
      </Text>
    </Screen>
  );
}
