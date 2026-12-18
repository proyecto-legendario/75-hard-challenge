import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Linking, View } from 'react-native';

import {
  Banner,
  Button,
  Card,
  Icon,
  IconButton,
  ListGroup,
  ListRow,
  Screen,
  Section,
  SegmentedControl,
  Text,
  TimeField,
} from '@/components';
import { ReminderLevels, reminderCategoryLabels } from '@/components/ReminderLevels';
import {
  getReminderCategories,
  REMINDER_CAPS,
  type ReminderPreferences,
} from '@/services/reminderPreferences';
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
  const preferences = useAppStore((s) => s.settings.reminderPreferences);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const coverage = useAppStore((s) => s.reminderCoverageThrough);
  const tick = useAppStore((s) => s.tick);
  const savingPreferences = useRef(false);
  const [openSchedule, setOpenSchedule] = useState<string | null>(null);
  const toggleSchedule = (key: string) => setOpenSchedule((open) => (open === key ? null : key));
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useFocusEffect(
    useCallback(() => {
      const refreshPermission = () => void getNotificationPermission().then(setPermission);
      refreshPermission();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refreshPermission();
      });
      return () => subscription.remove();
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

  const writePreferences = async (next: ReminderPreferences) => {
    if (savingPreferences.current) return;
    savingPreferences.current = true;
    try {
      await updateSettings({ reminderPreferences: next });
      const hasTimes =
        next.level === 'basic' ||
        (next.level === 'general' && next.general.length > 0) ||
        (next.level === 'activity' &&
          attempt &&
          getReminderCategories(attempt.definition).some(
            (category) => next.activity[category].length,
          ));
      if (hasTimes && permission === 'undetermined') await ensurePermission();
      tick();
    } finally {
      savingPreferences.current = false;
    }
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

      <Section title={t('reminders.levelTitle')}>
        <ReminderLevels
          level={preferences.level}
          includeOff
          onChange={(level) => void writePreferences({ ...preferences, level })}
        />
      </Section>

      {preferences.level === 'general' ? (
        <ScheduleEditor
          title={t('reminders.general')}
          expanded={openSchedule === 'general'}
          onToggle={() => toggleSchedule('general')}
          times={preferences.general}
          cap={3}
          onChange={(general) => void writePreferences({ ...preferences, general })}
        />
      ) : null}
      {preferences.level === 'activity' && attempt ? (
        <Section title={t('reminders.editSchedule')}>
          {getReminderCategories(attempt.definition).map((category) => (
            <ScheduleEditor
              key={category}
              title={t(reminderCategoryLabels[category])}
              expanded={openSchedule === category}
              onToggle={() => toggleSchedule(category)}
              times={preferences.activity[category]}
              cap={REMINDER_CAPS[category]}
              onChange={(times) =>
                void writePreferences({
                  ...preferences,
                  activity: { ...preferences.activity, [category]: times },
                })
              }
            />
          ))}
        </Section>
      ) : null}

      {preferences.level === 'basic' ? (
        <>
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
        </>
      ) : null}
      {preferences.level === 'basic' ||
      (preferences.level === 'activity' &&
        attempt &&
        getReminderCategories(attempt.definition).length === 0) ? (
        <Section title={t('reminders.perTask')}>
          <ListGroup>
            {taskRows
              .filter((row) => preferences.level === 'basic' || row.id !== null)
              .map((row) => {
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
      ) : null}
      {preferences.level !== 'off' ? (
        <Text variant="caption" color="textMuted">
          {coverage
            ? t('reminders.coverage', {
                date: coverage.toLocaleString(i18n.locale, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }),
              })
            : t('reminders.coverageEmpty')}
        </Text>
      ) : null}
    </Screen>
  );
}

function ScheduleEditor({
  title,
  times,
  cap,
  expanded,
  onToggle,
  onChange,
}: {
  title: string;
  times: readonly string[];
  cap: number;
  expanded: boolean;
  onToggle: () => void;
  onChange: (times: string[]) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const labels = times.map((time) => i18n.formatMinutes(parseTime(time)!));
  const summary = labels.length ? labels.join(' · ') : t('common.off');
  const spareTime = Array.from({ length: 24 }, (_, index) => formatTime((9 + index) * 60)).find(
    (time) => !times.includes(time),
  );

  return (
    <Card padding="none">
      <ListRow
        title={title}
        subtitle={expanded ? undefined : summary}
        accessibilityHint={expanded ? undefined : summary}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        showChevron={false}
        right={<Icon name={expanded ? 'chevron.up' : 'chevron.down'} color="textMuted" />}
      />
      {expanded ? (
        <View style={{ paddingHorizontal: theme.space.lg, paddingBottom: theme.space.sm }}>
          {times.map((time, index) => (
            <View
              key={index}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTopWidth: theme.sizes.border,
                borderTopColor: theme.colors.border,
              }}
            >
              <TimeField
                hideLabel
                label={`${title}, ${labels[index]}`}
                minutes={parseTime(time)!}
                onChange={(minutes) => {
                  const next = formatTime(minutes);
                  if (!times.includes(next))
                    onChange(times.map((value, slot) => (slot === index ? next : value)));
                }}
              />
              <IconButton
                icon="minus.circle"
                color="danger"
                label={`${t('reminders.removeTime')}, ${labels[index]}`}
                onPress={() => onChange(times.filter((_, slot) => slot !== index))}
              />
            </View>
          ))}
          {times.length < cap && spareTime ? (
            <Button
              label={t('reminders.addTime')}
              variant="ghost"
              size="small"
              onPress={() => onChange([...times, spareTime])}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
