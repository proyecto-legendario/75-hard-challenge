import { router, useGlobalSearchParams, usePathname, useRootNavigationState } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

import { dailyCheckInBridge, subscribeToSiriInbox } from '@/services/dailyCheckIn';
import { STARTUP_DIAGNOSTICS_ENABLED } from '@/services/startupDiagnostics';
import { useAppStore } from '@/state/appStore';

const destinations = {
  reading: '/reading/add',
  workout: '/exercise/add',
} as const;

export function OpenFormInbox() {
  const path = usePathname();
  const { id } = useGlobalSearchParams<{ id?: string }>();
  const navigationKey = useRootNavigationState()?.key;
  const onboarded = useAppStore((state) => state.settings.onboardingComplete);
  const ready =
    navigationKey && onboarded && path !== '/' && path !== '/onboarding' && path !== '/check-in';
  const pendingForm = useRef<keyof typeof destinations | null>(null);
  const checking = useRef(false);
  const recheck = useRef(false);

  const openPendingForm = useEffectEvent(() => {
    const form = pendingForm.current;
    if (!ready || !form || AppState.currentState === 'background') return;

    const destination = destinations[form];
    if (path !== destination) router.navigate(destination);
    else if (form === 'workout' && id) router.push(destination);
    pendingForm.current = null;
  });

  useEffect(() => {
    if (STARTUP_DIAGNOSTICS_ENABLED) return;
    const bridge = dailyCheckInBridge;
    const take = bridge?.takeOpenForm?.bind(bridge);
    if (!bridge || !take || !ready) return;

    const check = async () => {
      if (checking.current) {
        recheck.current = true;
        return;
      }
      checking.current = true;
      try {
        do {
          recheck.current = false;
          openPendingForm();
          if (pendingForm.current) break;
          const form = await take();
          if (form === 'reading' || form === 'workout') pendingForm.current = form;
          openPendingForm();
        } while (recheck.current && !pendingForm.current);
      } catch {
        // The next foreground event can retry the native read.
      } finally {
        checking.current = false;
      }
    };

    const nativeSubscription = subscribeToSiriInbox(bridge, 'openFormQueued', () => void check());
    const foregroundSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    void check();
    return () => {
      nativeSubscription.remove();
      foregroundSubscription.remove();
    };
  }, [ready]);

  return null;
}
