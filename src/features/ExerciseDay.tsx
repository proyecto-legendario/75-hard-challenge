import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Icon, ListGroup, ListRow, Row, Text, TextField } from '@/components';
import type { ExerciseRecord } from '@/data/repositories';
import type { DayKey } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { hapticTap } from '@/services/haptics';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

import {
  exerciseActivities,
  exerciseIcons,
  exerciseLimitError,
  MAX_EXERCISE_MINUTES_PER_DAY,
  MAX_EXERCISES_PER_DAY,
  remainingExerciseMinutes,
  taskExerciseEntries,
  type ExerciseActivity,
} from './exerciseLog';

export function ExerciseRows({
  entries,
  editable = true,
}: {
  entries: readonly ExerciseRecord[];
  editable?: boolean;
}) {
  const { t, formatNumber } = useI18n();
  if (!entries.length) return null;

  return (
    <ListGroup>
      {entries.map((entry) => (
        <ListRow
          key={entry.id}
          title={t(`exercise.${entry.activity}`)}
          subtitle={t(entry.healthId ? 'exercise.appleHealth' : 'exercise.manual')}
          value={t('exercise.minutes', { minutes: formatNumber(entry.minutes) })}
          icon={exerciseIcons[entry.activity]}
          onPress={
            editable
              ? () => router.push({ pathname: '/exercise/add', params: { id: entry.id } })
              : undefined
          }
        />
      ))}
    </ListGroup>
  );
}

export function ExerciseDay({ dayKey }: { dayKey: string }) {
  const { t, formatNumber } = useI18n();
  const theme = useTheme();
  const entries = useAppStore((s) => s.exerciseEntries).filter((entry) => entry.dayKey === dayKey);
  const [expanded, setExpanded] = useState(false);
  const title = t('exercise.today');
  const total = entries.reduce((sum, entry) => sum + entry.minutes, 0);

  return (
    <View style={{ gap: theme.space.sm, paddingLeft: theme.space.sm }}>
      <Row style={{ paddingHorizontal: theme.space.xs }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((shown) => !shown)}
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            flex: 1,
            gap: theme.space.xs,
            minHeight: theme.sizes.hitTarget,
          }}
        >
          <Icon
            name={expanded ? 'chevron.down' : 'chevron.right'}
            size={theme.sizes.iconSmall}
            color="textMuted"
          />
          <Text variant="label" color="textMuted">
            {entries.length
              ? t('exercise.todayCount', { label: title, count: formatNumber(entries.length) })
              : title}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate('/exercise')}
          hitSlop={8}
        >
          <Text variant="caption" color="accent">
            {t('reading.seeAll')}
          </Text>
        </Pressable>
      </Row>
      {expanded ? (
        <>
          {entries.length ? (
            <Text variant="caption" color="textMuted">
              {t('exercise.total', { minutes: formatNumber(total) })}
            </Text>
          ) : null}
          <ExerciseRows entries={entries} />
          <Button
            label={t('exercise.widgetAdd')}
            icon="plus"
            variant="secondary"
            size="small"
            onPress={() => router.push('/exercise/add')}
          />
        </>
      ) : null}
    </View>
  );
}

/**
 * Exercise log inside a workout task's checklist drawer: the entries logged
 * under this task on `dayKey`, plus an inline form to add one.
 */
export function ExerciseTaskLog({
  dayKey,
  taskId,
  editable,
}: {
  dayKey: DayKey;
  taskId: string;
  editable: boolean;
}) {
  const { t, formatNumber } = useI18n();
  const theme = useTheme();
  const allEntries = useAppStore((s) => s.exerciseEntries);
  const saveExercise = useAppStore((s) => s.saveExercise);
  const [activity, setActivity] = useState<ExerciseActivity | undefined>();
  const [minutes, setMinutes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const entries = taskExerciseEntries(allEntries, dayKey, taskId);
  const dayEntries = allEntries.filter((entry) => entry.dayKey === dayKey);
  const total = entries.reduce((sum, entry) => sum + entry.minutes, 0);
  const validMinutes =
    /^\d+$/.test(minutes) && Number.isSafeInteger(Number(minutes)) && Number(minutes) > 0;
  const limitError = validMinutes ? exerciseLimitError(dayEntries, Number(minutes)) : null;
  const dayFull = dayEntries.length >= MAX_EXERCISES_PER_DAY;

  const save = async () => {
    setSubmitted(true);
    if (!activity || !validMinutes || limitError || saving) return;
    setSaving(true);
    try {
      await saveExercise({ dayKey, activity, minutes: Number(minutes), taskId });
      setActivity(undefined);
      setMinutes('');
      setSubmitted(false);
    } catch {
      Alert.alert(t('error.title'), t('error.generic'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: theme.space.sm }}>
      {entries.length ? (
        <>
          <ExerciseRows entries={entries} editable={editable} />
          <Text variant="caption" color="textMuted">
            {t('exercise.total', { minutes: formatNumber(total) })}
          </Text>
        </>
      ) : null}

      {editable && dayFull ? (
        <Text variant="caption" color="textMuted">
          {t('exercise.tooManyEntries', { count: formatNumber(MAX_EXERCISES_PER_DAY) })}
        </Text>
      ) : null}

      {editable && !dayFull ? (
        <>
          <Text variant="label" color="textMuted">
            {t('exercise.activity')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.xs }}>
            {exerciseActivities.map((option) => {
              const selected = option === activity;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    hapticTap();
                    setActivity(option);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.space.xxs,
                    paddingHorizontal: theme.space.sm,
                    paddingVertical: theme.space.xs,
                    borderRadius: theme.radii.pill,
                    backgroundColor: selected ? theme.colors.accent : theme.colors.surfaceRaised,
                    borderWidth: theme.sizes.border,
                    borderColor: selected ? theme.colors.accent : theme.colors.border,
                  }}
                >
                  <Icon
                    name={exerciseIcons[option]}
                    size={theme.sizes.iconSmall - 4}
                    color={selected ? 'onAccent' : 'textMuted'}
                  />
                  <Text variant="caption" color={selected ? 'onAccent' : 'text'}>
                    {t(`exercise.${option}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {submitted && !activity ? (
            <Text variant="caption" color="danger">
              {t('exercise.chooseType')}
            </Text>
          ) : null}
          <TextField
            label={t('exercise.duration')}
            value={minutes}
            onChangeText={(value) => setMinutes(value.replace(/\D/g, ''))}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={4}
          />
          {submitted && !validMinutes ? (
            <Text variant="caption" color="danger">
              {t('exercise.invalidMinutes')}
            </Text>
          ) : null}
          {submitted && limitError === 'tooManyMinutes' ? (
            <Text variant="caption" color="danger">
              {t('exercise.tooManyMinutes', {
                hours: formatNumber(MAX_EXERCISE_MINUTES_PER_DAY / 60),
                minutes: formatNumber(remainingExerciseMinutes(dayEntries)),
              })}
            </Text>
          ) : null}
          <Button
            label={t('exercise.widgetAdd')}
            icon="plus"
            size="small"
            loading={saving}
            onPress={() => void save()}
          />
        </>
      ) : null}

      <Pressable
        accessibilityRole="link"
        onPress={() => router.navigate('/exercise')}
        hitSlop={8}
        style={{ alignSelf: 'flex-start' }}
      >
        <Text variant="caption" color="accent">
          {t('reading.seeAll')}
        </Text>
      </Pressable>
    </View>
  );
}
