import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { ErrorState, IconButton, LoadingState } from '@/components';
import { closeModal } from '@/features/closeModal';
import { DailyCheckInInbox } from '@/features/DailyCheckInInbox';
import { OpenFormInbox } from '@/features/OpenFormInbox';
import { I18nProvider, useI18n } from '@/i18n';
import { installNotificationHandler } from '@/services/notifications';
import { STARTUP_DIAGNOSTICS_ENABLED } from '@/services/startupDiagnostics';
import { resolveLocale, useAppStore } from '@/state/appStore';
import { ThemeProvider, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const TICK_MS = 30_000;

function AppStack() {
  const theme = useTheme();
  const { t } = useI18n();
  const status = useAppStore((s) => s.status);
  const bootError = useAppStore((s) => s.bootError);
  const boot = useAppStore((s) => s.boot);

  useEffect(() => {
    if (status !== 'booting') void SplashScreen.hideAsync().catch(() => {});
  }, [status]);

  if (status === 'booting') return <LoadingState label={t('boot.loading')} />;
  if (status === 'error') {
    return (
      <ErrorState
        title={t('boot.errorTitle')}
        body={t('boot.errorBody', { detail: bootError ?? '' })}
        retryLabel={t('common.retry')}
        onRetry={() => void boot()}
      />
    );
  }

  const headerOptions = {
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.accent,
    headerTitleStyle: { color: theme.colors.text, fontWeight: '700' as const },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: { backgroundColor: theme.colors.background },
  };
  const modal = { presentation: 'modal' as const, headerShown: true };
  const dismissibleModal = {
    ...modal,
    headerRight: () => <IconButton icon="xmark" label={t('common.close')} onPress={closeModal} />,
  };

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={headerOptions}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('tabs.today') }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="restart" options={{ ...modal, title: '' }} />
        <Stack.Screen
          name="check-in"
          options={{ ...modal, title: '', gestureEnabled: false, headerBackVisible: false }}
        />
        <Stack.Screen name="note" options={{ ...modal, title: t('note.title') }} />
        <Stack.Screen name="exercise/add" options={{ ...modal, title: t('exercise.widgetAdd') }} />
        <Stack.Screen name="reading/add" options={{ ...dismissibleModal, title: '' }} />
        <Stack.Screen name="share" options={{ ...dismissibleModal, title: t('share.title') }} />
        <Stack.Screen name="day/[dayKey]" options={{ title: '' }} />
        <Stack.Screen name="photos/[id]" options={{ title: '' }} />
        <Stack.Screen name="photos/compare" options={{ title: t('compare.title') }} />
        <Stack.Screen name="attempts/index" options={{ title: t('attempts.title') }} />
        <Stack.Screen name="attempts/[id]" options={{ title: '' }} />
        <Stack.Screen name="challenges/index" options={{ title: t('challenges.title') }} />
        <Stack.Screen name="challenges/start" options={{ ...modal, title: t('start.title') }} />
        <Stack.Screen name="challenges/edit" options={{ ...modal, title: t('editor.title') }} />
        <Stack.Screen name="settings/day-end" options={{ title: t('dayEnd.title') }} />
        <Stack.Screen name="settings/reminders" options={{ title: t('reminders.title') }} />
        <Stack.Screen name="settings/health" options={{ title: t('health.title') }} />
        <Stack.Screen name="settings/appearance" options={{ title: t('appearance.title') }} />
        <Stack.Screen name="settings/privacy" options={{ title: t('privacy.title') }} />
        <Stack.Screen name="dev" options={{ title: t('dev.title') }} />
        <Stack.Screen
          name="startup-diagnostics"
          options={{ title: t('startupDiagnostics.title') }}
        />
      </Stack>
      <DailyCheckInInbox />
      <OpenFormInbox />
    </>
  );
}

export default function RootLayout() {
  const settings = useAppStore((s) => s.settings);
  const boot = useAppStore((s) => s.boot);
  const tick = useAppStore((s) => s.tick);
  const onForeground = useAppStore((s) => s.onForeground);

  useEffect(() => {
    if (!STARTUP_DIAGNOSTICS_ENABLED) installNotificationHandler();
    void boot();
  }, [boot]);

  // Re-evaluate on a slow tick (day boundaries) and whenever the app returns.
  useEffect(() => {
    const id = setInterval(tick, TICK_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void onForeground();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [tick, onForeground]);

  return (
    <ThemeProvider presetId={settings.themePreset} scheme={settings.colorScheme}>
      <I18nProvider locale={resolveLocale(settings)}>
        <AppStack />
      </I18nProvider>
    </ThemeProvider>
  );
}
