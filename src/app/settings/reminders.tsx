import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';

import {
  Banner,
  Card,
  ListGroup,
  ListRow,
  Screen,
  Section,
  SegmentedControl,
  Text,
  TimeField,
} from '@/components';
import { APP_CONFIG } from '@/config/app';
import { useI18n } from '@/i18n';
import {
  getNotificationPermission,
  requestNotificationPermission,
  type NotificationPermission,
} from '@/services/notifications';
import { formatTime, parseTime } from '@/services/reminderPlan';
import { CHECKIN_REMINDER_ID, useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const LEADS = [30, 60, 90, 120, 180] as const;

export default function Reminders() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const reminders = useAppStore((s) => s.reminders);
  const attempt = useAppStore((s) => s.attempt);
  const dayEnd = useAppStore((s) => s.settings.dayEndMinutes);
  const saveReminder = useAppStore((s) => s.saveReminder);
  const tick = useAppStore((s) => s.tick);
  const backupReminder = useAppStore((s) => s.settings.backupReminderEnabled);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useFocusEffect(
    useCallback(() => {
      void getNotificationPermission().then(setPermission);
    }, []),
  );

  const eod = reminders.find((r) => r.kind === 'end_of_day');
  const eodLead = eod?.leadMinutes ?? APP_CONFIG.notifications.defaultEndOfDayLeadMinutes;
  const taskReminder = (taskId: string | null) =>
    reminders.find((r) => r.kind === 'task' && r.taskId === taskId);

  /** Asks for permission in context, the first time a reminder is switched on. */
  const ensurePermission = async () => {
    const p = await requestNotificationPermission();
    setPermission(p);
    return p === 'granted';
  };

  const save = async (input: Parameters<typeof saveReminder>[0]) => {
    if (input.enabled && !(await ensurePermission())) return;
    await saveReminder(input);
    tick();
  };

  const taskRows = [
    {
      id: null as string | null,
      title: t('reminders.checkin'),
      subtitle: t('reminders.checkinBody'),
    },
    ...(attempt?.definition.tasks ?? []).map((task) => ({
      id: task.id,
      title: i18n.localize(task.title),
      subtitle: undefined,
    })),
  ];

  return (
    <Screen>
      {permission === 'denied' ? (
        <Banner
          icon="bell.slash.fill"
          title={t('reminders.deniedTitle')}
          body={t('reminders.deniedBody')}
          actionLabel={t('reminders.openSettings')}
          onAction={() => void Linking.openSettings()}
          tone="warning"
        />
      ) : null}
      <Text variant="callout" color="textMuted">
        {t('reminders.body')}
      </Text>

      <Section title={t('reminders.endOfDay')}>
        <Card padding="none">
          <ListRow
            title={t('onboarding.eodReminder')}
            subtitle={t('reminders.eodBody', {
              time: i18n.formatMinutes(dayEnd - eodLead),
              end: i18n.formatMinutes(dayEnd),
            })}
            toggle={{
              value: eod?.enabled ?? false,
              onChange: (enabled) =>
                void save({
                  kind: 'end_of_day',
                  taskId: null,
                  time: null,
                  leadMinutes: eodLead,
                  enabled,
                }),
            }}
          />
          {eod?.enabled ? (
            <View style={{ padding: theme.space.lg, paddingTop: 0, gap: theme.space.xs }}>
              <Text variant="caption" color="textMuted">
                {t('reminders.leadLabel')}
              </Text>
              <SegmentedControl
                accessibilityLabel={t('reminders.leadLabel')}
                value={String(eodLead)}
                options={LEADS.map((m) => ({
                  value: String(m),
                  label: t('reminders.leadOption', { minutes: m }),
                }))}
                onChange={(v) =>
                  void save({
                    kind: 'end_of_day',
                    taskId: null,
                    time: null,
                    leadMinutes: Number(v),
                    enabled: true,
                  })
                }
              />
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title={t('reminders.perTask')}>
        <ListGroup>
          {taskRows.map((row) => {
            const r = taskReminder(row.id);
            const minutes = parseTime(r?.time ?? '') ?? 9 * 60;
            return (
              <View key={row.id ?? CHECKIN_REMINDER_ID}>
                <ListRow
                  title={row.title}
                  subtitle={row.subtitle}
                  toggle={{
                    value: r?.enabled ?? false,
                    onChange: (enabled) =>
                      void save({
                        kind: 'task',
                        taskId: row.id,
                        time: formatTime(minutes),
                        leadMinutes: null,
                        enabled,
                      }),
                  }}
                />
                {r?.enabled ? (
                  <View
                    style={{ paddingHorizontal: theme.space.lg, paddingBottom: theme.space.sm }}
                  >
                    <TimeField
                      label={t('reminders.at')}
                      minutes={minutes}
                      onChange={(m) =>
                        void save({
                          kind: 'task',
                          taskId: row.id,
                          time: formatTime(m),
                          leadMinutes: null,
                          enabled: true,
                        })
                      }
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </ListGroup>
      </Section>
      <Section title={t('settings.data')}>
        <ListGroup>
          <ListRow
            title={t('reminders.backup')}
            subtitle={t('reminders.backupBody')}
            toggle={{
              value: backupReminder,
              onChange: (enabled) =>
                void (async () => {
                  if (enabled && !(await ensurePermission())) return;
                  await updateSettings({ backupReminderEnabled: enabled });
                })(),
            }}
          />
        </ListGroup>
      </Section>
      <Text variant="caption" color="textMuted">
        {t('reminders.footnote', { days: APP_CONFIG.notifications.horizonDays })}
      </Text>
    </Screen>
  );
}
