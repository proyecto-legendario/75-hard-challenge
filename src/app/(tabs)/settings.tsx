import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ListGroup, ListRow, Screen, ScreenTitle, Section, Text } from '@/components';
import { formatDayEnd } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { DEV_TOOLS_ENABLED } from '@/services/clock';
import { STARTUP_DIAGNOSTICS_ENABLED } from '@/services/startupDiagnostics';
import { useAppStore } from '@/state/appStore';

export default function Settings() {
  const i18n = useI18n();
  const { t } = i18n;
  const attempt = useAppStore((s) => s.attempt);
  const settings = useAppStore((s) => s.settings);
  const abandonAttempt = useAppStore((s) => s.abandonAttempt);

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
          {STARTUP_DIAGNOSTICS_ENABLED ? (
            <ListRow
              icon="hammer.fill"
              title={t('startupDiagnostics.title')}
              onPress={() => router.push('/startup-diagnostics')}
            />
          ) : null}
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
