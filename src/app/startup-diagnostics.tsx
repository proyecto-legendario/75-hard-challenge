import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components';
import { useI18n } from '@/i18n';
import {
  runAllStartupIntegrations,
  runStartupIntegration,
  STARTUP_DIAGNOSTICS_ENABLED,
  startupIntegrationIds,
  type StartupIntegrationId,
} from '@/services/startupDiagnostics';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

type Attempt = {
  id: StartupIntegrationId | 'all';
  status: 'running' | 'completed' | 'error' | 'skipped';
};

export default function StartupDiagnostics() {
  const { t } = useI18n();
  const theme = useTheme();
  const running = useRef(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);

  if (!STARTUP_DIAGNOSTICS_ENABLED) return <Redirect href="/" />;

  const run = async (id: Attempt['id']) => {
    if (running.current) return;
    const healthEnabled = useAppStore.getState().settings.healthEnabled;
    if (id === 'healthkit' && !healthEnabled) {
      setAttempt({ id, status: 'skipped' });
      return;
    }
    running.current = true;
    setAttempt({ id, status: 'running' });
    try {
      if (id === 'all') await runAllStartupIntegrations(healthEnabled);
      else await runStartupIntegration(id);
      // Some native void calls return before work on their queue finishes.
      await new Promise<void>((resolve) => setTimeout(resolve, 1000));
      setAttempt({ id, status: 'completed' });
    } catch {
      setAttempt({ id, status: 'error' });
    } finally {
      running.current = false;
    }
  };

  return (
    <Screen>
      <Card tone="dangerMuted">
        <Text variant="callout">{t('startupDiagnostics.instructions')}</Text>
      </Card>
      <View style={{ gap: theme.space.sm }}>
        <Button
          label={t('startupDiagnostics.all')}
          disabled={attempt?.status === 'running'}
          onPress={() => void run('all')}
          block
        />
        {startupIntegrationIds.map((id) => (
          <Button
            key={id}
            label={t(`startupDiagnostics.${id}`)}
            variant="secondary"
            disabled={attempt?.status === 'running'}
            onPress={() => void run(id)}
            block
          />
        ))}
      </View>
      {attempt ? (
        <Text variant="callout" selectable>
          {t(`startupDiagnostics.${attempt.status}`, {
            name: t(
              attempt.id === 'all'
                ? 'startupDiagnostics.combined'
                : `startupDiagnostics.${attempt.id}`,
            ),
          })}
        </Text>
      ) : null}
    </Screen>
  );
}
