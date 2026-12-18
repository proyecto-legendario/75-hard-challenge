import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, View } from 'react-native';

import { ChecklistItem, Section, Text } from '@/components';
import type { TaskLogRecord } from '@/data/repositories';
import type { DayKey } from '@/engine/dayKey';
import { taskTarget } from '@/engine/evaluate';
import type { DayEvaluation, TaskDefinition } from '@/engine/types';
import { useI18n, type Translator } from '@/i18n';
import { nowMs } from '@/services/clock';
import { photoUri, pickPhoto } from '@/services/photos';
import { useAppStore, type ActionResult } from '@/state/appStore';

import { ExerciseTaskLog } from './ExerciseDay';
import { isWorkoutTask, taskExerciseEntries } from './exerciseLog';
import { MaterialList } from './MaterialList';
import { summarize } from './summarize';
import { useActionFeedback } from './useActionFeedback';

export { useActionFeedback } from './useActionFeedback';

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Progress text under a task title. */
export function taskDetail(
  task: TaskDefinition,
  log: TaskLogRecord | undefined,
  i18n: Translator,
  live: number,
): string | undefined {
  const unit = i18n.localize(task.unit);
  switch (task.type) {
    case 'counter':
      return i18n
        .t('task.counterDetail', {
          value: i18n.formatNumber(log?.value ?? 0),
          target: i18n.formatNumber(taskTarget(task)),
          unit,
        })
        .trim();
    case 'timer': {
      const running = log?.timerStartedAt ? Math.max(0, (live - log.timerStartedAt) / 1000) : 0;
      return i18n.t('task.timerDetail', {
        value: formatDuration((log?.value ?? 0) + running),
        target: i18n.formatNumber(taskTarget(task)),
      });
    }
    case 'photo':
      return log?.value ? undefined : i18n.t('task.photoDetail');
    case 'note': {
      const text = (log?.text ?? '').trim();
      return text ? text.slice(0, 80) : i18n.t('task.noteDetail');
    }
    case 'checkbox':
      return i18n.localize(task.description) || undefined;
  }
}

/** Opens camera/library for a photo task on `dayKey`. */
export function usePhotoCapture() {
  const i18n = useI18n();
  const addPhoto = useAppStore((s) => s.addPhoto);
  const feedback = useActionFeedback();
  return (dayKey: DayKey, taskId: string | null) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: i18n.t('photo.sheetTitle'),
        options: [
          i18n.t('photo.takePhoto'),
          i18n.t('photo.chooseFromLibrary'),
          i18n.t('common.cancel'),
        ],
        cancelButtonIndex: 2,
      },
      async (index) => {
        if (index !== 0 && index !== 1) return;
        const picked = await pickPhoto(index === 0 ? 'camera' : 'library');
        if (picked.kind === 'denied') {
          Alert.alert(i18n.t('photo.cameraDeniedTitle'), i18n.t('photo.cameraDeniedBody'));
          return;
        }
        if (picked.kind !== 'picked') return;
        feedback(await addPhoto(dayKey, taskId, picked));
      },
    );
  };
}

/**
 * Checklist for one logical day of the active attempt. Used by Today and by
 * the past-day screen (backfill). `editable` false renders read-only rows.
 */
export function DayChecklist({
  tasks,
  day,
  logs,
  editable,
  groupByCompletion = false,
}: {
  tasks: readonly TaskDefinition[];
  day: DayEvaluation | null;
  logs: readonly TaskLogRecord[];
  editable: boolean;
  groupByCompletion?: boolean;
}) {
  const i18n = useI18n();
  const feedback = useActionFeedback();
  const capture = usePhotoCapture();
  const photos = useAppStore((s) => s.photos);
  const attempt = useAppStore((s) => s.attempt);
  const materials = useAppStore((s) => s.materials);
  const exerciseEntries = useAppStore((s) => s.exerciseEntries);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const stepCounter = useAppStore((s) => s.stepCounter);
  const toggleTimer = useAppStore((s) => s.toggleTimer);
  const dayKey = day?.dayKey;
  // Open reading drawers, keyed by `${dayKey}:${taskId}`.
  const [openDetails, setOpenDetails] = useState<Record<string, boolean>>({});
  const setDetailsOpen = (key: string, open: boolean) =>
    setOpenDetails((prev) => ({ ...prev, [key]: open }));

  // Live clock for running timers only.
  const anyRunning = logs.some((l) => l.dayKey === dayKey && l.timerStartedAt);
  const [live, setLive] = useState(nowMs());
  useEffect(() => {
    if (!anyRunning) return;
    const id = setInterval(() => setLive(nowMs()), 1000);
    return () => clearInterval(id);
  }, [anyRunning]);

  if (!day || !dayKey) return null;

  const rows = tasks.map((task) => {
    const log = logs.find(
      (candidate) => candidate.taskId === task.id && candidate.dayKey === dayKey,
    );
    const done = day.taskDone[task.id] ?? false;
    const logged = materials.filter(
      (material) =>
        material.attemptId === attempt?.id &&
        material.dayKey === dayKey &&
        material.taskId === task.id,
    );
    const workout = isWorkoutTask(task);
    const exercise = workout ? taskExerciseEntries(exerciseEntries, dayKey, task.id) : [];
    return {
      task,
      log,
      done,
      logged,
      workout,
      exercise,
      // Reading and workout tasks open their log once checked, or whenever
      // something is logged under them.
      showMaterials: Boolean(task.logMaterial) && (done || logged.length > 0),
      showExercise: workout && (done || exercise.length > 0),
    };
  });

  const renderRows = (items: typeof rows) =>
    items.map(({ task, log, done, logged, workout, exercise, showMaterials, showExercise }) => {
      const photo =
        task.type === 'photo' && log?.text ? photos.find((p) => p.id === log.text) : undefined;
      // Reading tasks are a plain check: no page counter on the row.
      const reading = Boolean(task.logMaterial) && task.type === 'counter';
      const detailsKey = `${dayKey}:${task.id}`;
      const showDetails = showMaterials || showExercise;
      const detailsOpen = showDetails && (openDetails[detailsKey] ?? false);
      const detailsLabel = i18n.t(workout ? 'exercise.today' : 'reading.listLabel');
      const progress = reading
        ? undefined
        : task.type === 'counter'
          ? (log?.value ?? 0) / taskTarget(task)
          : task.type === 'timer'
            ? (log?.value ?? 0) / (taskTarget(task) * 60)
            : undefined;
      const title = i18n.localize(task.title);
      const run = (fn: () => Promise<ActionResult>) => void fn().then(feedback);

      const onPress = () => {
        if (task.type === 'photo') {
          if (done && photo) router.push({ pathname: '/photos/[id]', params: { id: photo.id } });
          else capture(dayKey, task.id);
          return;
        }
        if (task.type === 'note') {
          router.push({ pathname: '/note', params: { dayKey, taskId: task.id } });
          return;
        }
        if ((task.logMaterial || workout) && editable) setDetailsOpen(detailsKey, !done);
        run(() => toggleTask(task.id, dayKey));
      };
      const detail =
        task.logMaterial && logged.length
          ? summarize(logged.map((material) => material.name))
          : workout && exercise.length
            ? summarize(
                exercise.map(
                  (entry) =>
                    `${i18n.t(`exercise.${entry.activity}`)} ${i18n.t('exercise.minutes', {
                      minutes: i18n.formatNumber(entry.minutes),
                    })}`,
                ),
              )
            : reading
              ? undefined
              : taskDetail(task, log, i18n, live);

      return (
        <View key={task.id} style={{ gap: 8 }}>
          <ChecklistItem
            type={reading ? 'checkbox' : task.type}
            title={title}
            detail={detail}
            done={done}
            progress={progress}
            optional={task.optional}
            optionalLabel={i18n.t('task.optional')}
            badge={
              log?.source === 'health' && done
                ? { icon: 'heart.fill', label: i18n.t('task.fromHealth') }
                : undefined
            }
            thumbnailUri={photo ? photoUri(photo.fileName) : null}
            timerRunning={Boolean(log?.timerStartedAt)}
            disabled={!editable}
            labels={{
              hint:
                task.type === 'photo'
                  ? i18n.t(done ? 'task.hintViewPhoto' : 'task.hintAddPhoto')
                  : task.type === 'note'
                    ? i18n.t('task.hintNote')
                    : i18n.t(done ? 'task.hintUndo' : 'task.hintDone'),
              increment: i18n.t('task.increment', { task: title }),
              decrement: i18n.t('task.decrement', { task: title }),
              timer: i18n.t(log?.timerStartedAt ? 'task.timerStop' : 'task.timerStart', {
                task: title,
              }),
              details: detailsLabel,
            }}
            onToggleDetails={
              showDetails ? () => setDetailsOpen(detailsKey, !detailsOpen) : undefined
            }
            detailsExpanded={detailsOpen}
            details={
              showDetails ? (
                <>
                  <Text variant="label" color="textMuted">
                    {detailsLabel}
                  </Text>
                  {showExercise ? (
                    <ExerciseTaskLog
                      key={detailsKey}
                      dayKey={dayKey}
                      taskId={task.id}
                      editable={editable}
                    />
                  ) : (
                    <MaterialList
                      key={detailsKey}
                      dayKey={dayKey}
                      taskId={task.id}
                      editable={editable}
                    />
                  )}
                </>
              ) : undefined
            }
            onPress={onPress}
            onIncrement={() => run(() => stepCounter(task.id, dayKey, 1))}
            onDecrement={() => run(() => stepCounter(task.id, dayKey, -1))}
            onTimer={() => run(() => toggleTimer(task.id, dayKey))}
          />
        </View>
      );
    });

  if (!groupByCompletion)
    return <Section title={i18n.t('today.tasksTitle')}>{renderRows(rows)}</Section>;

  const pending = rows.filter((row) => !row.done);
  const completed = rows.filter((row) => row.done);
  return (
    <>
      {pending.length > 0 ? (
        <Section title={i18n.t('today.pending')}>{renderRows(pending)}</Section>
      ) : null}
      {completed.length > 0 ? (
        <Section title={i18n.t('today.finished')}>{renderRows(completed)}</Section>
      ) : null}
    </>
  );
}
