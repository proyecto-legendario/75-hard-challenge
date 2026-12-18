import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import {
  Button,
  DateField,
  EmptyState,
  Icon,
  ListGroup,
  ListRow,
  Screen,
  ScreenTitle,
  Section,
  Text,
  TextField,
} from '@/components';
import type { ExerciseRecord } from '@/data/repositories';
import { compareDayKeys, logicalDayKey } from '@/engine/dayKey';
import { ExerciseRows } from '@/features/ExerciseDay';
import {
  defaultExerciseTask,
  exerciseActivities,
  exerciseIcons,
  exerciseLimitError,
  isWorkoutTask,
  MAX_EXERCISE_MINUTES_PER_DAY,
  MAX_EXERCISES_PER_DAY,
  remainingExerciseMinutes,
} from '@/features/exerciseLog';
import { useI18n } from '@/i18n';
import { now } from '@/services/clock';
import { useAppStore } from '@/state/appStore';

export default function ExerciseEntry() {
  const { id, source } = useLocalSearchParams<{ id?: string; source?: string }>();
  const { t } = useI18n();
  const entry = useAppStore((s) => s.exerciseEntries.find((item) => item.id === id));
  const close = () => {
    if (source === 'widget' || !router.canGoBack()) router.dismissTo('/today');
    else router.back();
  };

  if (id && !entry) {
    return (
      <Screen>
        <EmptyState icon="figure.mixed.cardio" title={t('error.notFound')} />
        <Button label={t('common.close')} onPress={close} />
      </Screen>
    );
  }

  return <ExerciseForm key={id ?? 'new'} entry={entry} close={close} />;
}

function ExerciseForm({ entry, close }: { entry?: ExerciseRecord; close: () => void }) {
  const { t, formatDay, formatNumber, localize } = useI18n();
  const entries = useAppStore((s) => s.exerciseEntries);
  const attempt = useAppStore((s) => s.attempt);
  const saveExercise = useAppStore((s) => s.saveExercise);
  const removeExercise = useAppStore((s) => s.removeExercise);
  const dayEndMinutes = useAppStore((s) => s.settings.dayEndMinutes);
  const today = logicalDayKey(now(), dayEndMinutes);
  const [activity, setActivity] = useState<ExerciseRecord['activity'] | undefined>(entry?.activity);
  const [chosenDay, setChosenDay] = useState<string | undefined>(entry?.dayKey);
  const [minutes, setMinutes] = useState(entry ? String(entry.minutes) : '');
  const [expanded, setExpanded] = useState(false);
  // undefined: not picked yet, so the task follows the activity default.
  const [taskChoice, setTaskChoice] = useState<string | null | undefined>(
    entry ? entry.taskId : undefined,
  );
  const [taskExpanded, setTaskExpanded] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const imported = Boolean(entry?.healthId);
  const dayKey = chosenDay ?? today;
  const validDay = compareDayKeys(dayKey, today) <= 0;
  const validMinutes =
    /^\d+$/.test(minutes) && Number.isSafeInteger(Number(minutes)) && Number(minutes) > 0;
  const dayEntries = entries.filter((item) => item.dayKey === dayKey && item.id !== entry?.id);
  const limitError = validMinutes ? exerciseLimitError(dayEntries, Number(minutes)) : null;
  const workoutTasks = attempt?.definition.tasks.filter(isWorkoutTask) ?? [];
  const showTask =
    !imported &&
    workoutTasks.length > 0 &&
    validDay &&
    attempt !== null &&
    compareDayKeys(dayKey, attempt.startDayKey) >= 0;
  const taskId =
    taskChoice === undefined
      ? defaultExerciseTask(workoutTasks, dayEntries, dayKey, activity)
      : workoutTasks.some((task) => task.id === taskChoice)
        ? taskChoice
        : null;
  const taskTitle = (id: string | null) => {
    const task = workoutTasks.find((item) => item.id === id);
    return task ? localize(task.title) : t('exercise.noTask');
  };

  const save = async () => {
    setSubmitted(true);
    if (!activity || !validMinutes || limitError || !validDay || saving) return;
    setSaving(true);
    try {
      await saveExercise({
        id: entry?.id,
        dayKey,
        activity,
        minutes: Number(minutes),
        // Off-attempt days link to nothing; an untouched old entry keeps its link.
        taskId: showTask ? taskId : entry && entry.dayKey === dayKey ? undefined : null,
      });
      close();
    } catch {
      setSaving(false);
      Alert.alert(t('error.title'), t('error.generic'));
    }
  };

  const confirmRemoval = () => {
    if (!entry || saving) return;
    const action = t(imported ? 'exercise.hide' : 'common.delete');
    Alert.alert(action, t(imported ? 'exercise.hideBody' : 'exercise.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: action,
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          try {
            await removeExercise(entry.id);
            close();
          } catch {
            setSaving(false);
            Alert.alert(t('error.title'), t('error.generic'));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenTitle
        title={t(imported ? 'exercise.details' : entry ? 'exercise.edit' : 'exercise.widgetAdd')}
      />
      {imported && entry ? (
        <Section title={formatDay(entry.dayKey, 'full')}>
          <ExerciseRows entries={[entry]} editable={false} />
        </Section>
      ) : (
        <>
          <Section title={t('exercise.activity')}>
            <ListGroup>
              <ListRow
                title={activity ? t(`exercise.${activity}`) : t('exercise.chooseType')}
                icon={activity ? exerciseIcons[activity] : undefined}
                onPress={() => setExpanded((shown) => !shown)}
                right={<Icon name={expanded ? 'chevron.up' : 'chevron.down'} color="textMuted" />}
                accessibilityHint={t('exercise.chooseType')}
                showChevron={false}
                accessibilityState={{ expanded }}
              />
              {expanded
                ? exerciseActivities.map((option) => (
                    <ListRow
                      key={option}
                      icon={exerciseIcons[option]}
                      title={t(`exercise.${option}`)}
                      onPress={() => {
                        setActivity(option);
                        setExpanded(false);
                      }}
                      showChevron={false}
                      accessibilityState={{ selected: option === activity }}
                    />
                  ))
                : null}
            </ListGroup>
            {submitted && !activity ? <Text color="danger">{t('exercise.chooseType')}</Text> : null}
          </Section>
          <TextField
            label={t('exercise.duration')}
            value={minutes}
            onChangeText={setMinutes}
            keyboardType="number-pad"
            maxLength={4}
          />
          {submitted && !validMinutes ? (
            <Text color="danger">{t('exercise.invalidMinutes')}</Text>
          ) : null}
          {submitted && limitError === 'tooManyMinutes' ? (
            <Text color="danger">
              {t('exercise.tooManyMinutes', {
                hours: formatNumber(MAX_EXERCISE_MINUTES_PER_DAY / 60),
                minutes: formatNumber(remainingExerciseMinutes(dayEntries)),
              })}
            </Text>
          ) : null}
          {submitted && limitError === 'tooManyEntries' ? (
            <Text color="danger">
              {t('exercise.tooManyEntries', { count: formatNumber(MAX_EXERCISES_PER_DAY) })}
            </Text>
          ) : null}
          <DateField
            label={t('exercise.day')}
            dayKey={dayKey}
            latestDay={today}
            onChange={setChosenDay}
          />
          {submitted && !validDay ? <Text color="danger">{t('exercise.invalidDay')}</Text> : null}
          {showTask ? (
            <Section title={t('exercise.task')}>
              <ListGroup>
                <ListRow
                  title={taskTitle(taskId)}
                  onPress={() => setTaskExpanded((shown) => !shown)}
                  right={
                    <Icon name={taskExpanded ? 'chevron.up' : 'chevron.down'} color="textMuted" />
                  }
                  accessibilityHint={t('exercise.chooseTask')}
                  showChevron={false}
                  accessibilityState={{ expanded: taskExpanded }}
                />
                {taskExpanded
                  ? [...workoutTasks.map((task) => task.id), null].map((option) => (
                      <ListRow
                        key={option ?? 'none'}
                        title={taskTitle(option)}
                        onPress={() => {
                          setTaskChoice(option);
                          setTaskExpanded(false);
                        }}
                        right={
                          option === taskId ? <Icon name="checkmark" color="accent" /> : undefined
                        }
                        showChevron={false}
                        accessibilityState={{ selected: option === taskId }}
                      />
                    ))
                  : null}
              </ListGroup>
            </Section>
          ) : null}
          {dayEntries.length ? (
            <Section title={t('exercise.existing', { count: formatNumber(dayEntries.length) })}>
              <ExerciseRows entries={dayEntries} editable={false} />
            </Section>
          ) : null}
          <Button label={t('common.save')} loading={saving} onPress={() => void save()} />
        </>
      )}
      {entry ? (
        <Button
          label={t(imported ? 'exercise.hide' : 'common.delete')}
          variant="secondary"
          disabled={saving}
          onPress={confirmRemoval}
        />
      ) : null}
      <Button label={t('common.cancel')} variant="secondary" disabled={saving} onPress={close} />
    </Screen>
  );
}
