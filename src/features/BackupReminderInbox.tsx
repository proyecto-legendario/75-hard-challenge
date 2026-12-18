import * as Notifications from 'expo-notifications';
import { router, usePathname, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useAppStore } from '@/state/appStore';

/** Opens Settings, where the backup actions live, when the backup reminder is tapped. */
export function BackupReminderInbox() {
  const response = Notifications.useLastNotificationResponse();
  const path = usePathname();
  const navigationKey = useRootNavigationState()?.key;
  const onboarded = useAppStore((state) => state.settings.onboardingComplete);
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!response || !navigationKey || !onboarded || path === '/' || path === '/onboarding') {
      return;
    }
    const request = response.notification.request;
    if (request.content.data?.kind !== 'backup' || handled.current === request.identifier) return;
    handled.current = request.identifier;
    if (path !== '/settings') router.navigate('/settings');
  }, [response, navigationKey, onboarded, path]);

  return null;
}
