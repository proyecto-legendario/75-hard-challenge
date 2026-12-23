import * as Notifications from 'expo-notifications';

import type { PlannedReminder } from './reminderPlan';
import { registerStartupIntegration, STARTUP_DIAGNOSTICS_ENABLED } from './startupDiagnostics';

/**
 * expo-notifications adapter. Permission is only requested from a screen that
 * explains why (onboarding reminders step, reminder settings) — never at launch.
 */

let handlerInstalled = false;

export function installNotificationHandler(): void {
  if (handlerInstalled) return;
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

if (STARTUP_DIAGNOSTICS_ENABLED) {
  registerStartupIntegration('notifications', installNotificationHandler);
}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  const current = await getNotificationPermission();
  if (current !== 'undetermined') return current;
  const p = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return p.granted ? 'granted' : 'denied';
}

let pendingUpdate: Promise<unknown> = Promise.resolve();

function queueReminderUpdate<T>(update: () => Promise<T>): Promise<T> {
  const next = pendingUpdate.then(update, update);
  pendingUpdate = next;
  return next;
}

function isReminderIdentifier(id: string): boolean {
  return id.startsWith('task-') || id.startsWith('eod-') || id.startsWith('grouped-');
}

/** Reconciles pending reminders and preserves unrelated notification requests. */
export function applyReminderPlan(plan: readonly PlannedReminder[]): Promise<boolean> {
  return queueReminderUpdate(async () => {
    if ((await getNotificationPermission()) !== 'granted') return false;
    const desired = new Map(plan.map((reminder) => [reminder.id, reminder]));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const request of scheduled) {
      if (!isReminderIdentifier(request.identifier)) continue;
      const reminder = desired.get(request.identifier);
      if (
        reminder &&
        request.content.data?.scheduledAt === reminder.date.getTime() &&
        request.content.title === reminder.title &&
        request.content.body === reminder.body
      ) {
        desired.delete(request.identifier);
      } else {
        await Notifications.cancelScheduledNotificationAsync(request.identifier);
      }
    }
    for (const reminder of desired.values()) {
      if (reminder.date.getTime() <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.id,
        content: {
          title: reminder.title,
          body: reminder.body,
          data: { ...reminder.data, scheduledAt: reminder.date.getTime() },
          sound: true,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.date },
      });
    }
    return true;
  });
}

export function cancelAllReminders(): Promise<void> {
  return queueReminderUpdate(async () => {
    for (const request of await Notifications.getAllScheduledNotificationsAsync()) {
      if (isReminderIdentifier(request.identifier)) {
        await Notifications.cancelScheduledNotificationAsync(request.identifier);
      }
    }
  });
}
