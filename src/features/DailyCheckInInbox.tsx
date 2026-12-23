import { router, usePathname, useRootNavigationState } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import {
  dailyCheckInBridge,
  peekDailyCheckInDraft,
  subscribeToSiriInbox,
} from '@/services/dailyCheckIn';
import { STARTUP_DIAGNOSTICS_ENABLED } from '@/services/startupDiagnostics';
import { useAppStore } from '@/state/appStore';

export function DailyCheckInInbox() {
  const path = usePathname();
  const navigationKey = useRootNavigationState()?.key;

  useEffect(() => {
    if (STARTUP_DIAGNOSTICS_ENABLED) return;
    if (!dailyCheckInBridge || !navigationKey || path === '/' || path === '/check-in') return;
    const bridge = dailyCheckInBridge;
    let active = true;
    let checking = false;
    let queued = false;

    const check = async () => {
      if (checking) {
        queued = true;
        return;
      }
      checking = true;
      try {
        do {
          queued = false;
          const draft = await peekDailyCheckInDraft();
          if (!draft || !active) break;
          if (await useAppStore.getState().hasCheckIn(draft.id)) {
            await bridge.removeDraft(draft.id);
            queued = true;
          } else if (active) {
            router.push('/check-in');
            break;
          }
        } while (active && queued);
      } catch {
        // A later foreground event retries without exposing the request payload.
      } finally {
        checking = false;
      }
    };

    const nativeSubscription = subscribeToSiriInbox(bridge, 'draftQueued', () => void check());
    const foregroundSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    void check();
    return () => {
      active = false;
      nativeSubscription.remove();
      foregroundSubscription.remove();
    };
  }, [navigationKey, path]);

  return null;
}
