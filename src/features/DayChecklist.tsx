import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActionSheetIOS, Alert, View } from 'react-native';

import { ChecklistItem, Section } from '@/components';
import type { TaskLogRecord } from '@/data/repositories';
import type { DayKey } from '@/engine/dayKey';
import { taskTarget } from '@/engine/evaluate';
import type { DayEvaluation, TaskDefinition } from '@/engine/types';
import { useI18n, type Translator } from '@/i18n';
import { nowMs } from '@/services/clock';
import { photoUri, pickPhoto } from '@/services/photos';
import { useAppStore, type ActionResult } from '@/state/appStore';

import { MaterialList } from './MaterialList';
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
  exerciseSection,
}: {
  tasks: readonly TaskDefinition[];
  day: DayEvaluation | null;
  logs: readonly TaskLogRecord[];
  editable: boolean;
  exerciseSection?: ReactNode;
}) {
  const i18n = useI18n();
  const feedback = useActionFeedback();
  const capture = usePhotoCapture();
  const photos = useAppStore((s) => s.photos);
  const attempt = useAppStore((s) => s.attempt);
  const materials = useAppStore((s) => s.materials);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const stepCounter = useAppStore((s) => s.stepCounter);
  const toggleTimer = useAppStore((s) => s.toggleTimer);
  const dayKey = day?.dayKey;

  // Live clock for running timers only.
  const anyRunning = logs.some((l) => l.dayKey === dayKey && l.timerStartedAt);
  const [live, setLive] = useState(nowMs());
  useEffect(() => {
    if (!anyRunning) return;
    const id = setInterval(() => setLive(nowMs()), 1000);
    return () => clearInterval(id);
  }, [anyRunning]);

  if (!day || !dayKey) return exerciseSection ?? null;

  const rows = tasks.map((task) => {
    const log = logs.find(
      (candidate) => candidate.taskId === task.id && candidate.dayKey === dayKey,
    );
    const done = day.taskDone[task.id] ?? false;
    const hasMaterials = materials.some(
      (material) =>
        material.attemptId === attempt?.id &&
        material.dayKey === dayKey &&
        material.taskId === task.id,
    );
    return {
      task,
      log,
      done,
      showMaterials: Boolean(task.logMaterial) && ((log?.value ?? 0) > 0 || done || hasMaterials),
    };
  });
  const firstReadingIndex = rows.findIndex(({ showMaterials }) => showMaterials);

  return (
    <Section title={i18n.t('today.tasksTitle')}>
      {rows.map(({ task, log, done, showMaterials }, index) => {
        const photo =
          task.type === 'photo' && log?.text ? photos.find((p) => p.id === log.text) : undefined;
        const progress =
          task.type === 'counter'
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
          run(() => toggleTask(task.id, dayKey));
        };

        return (
          <View key={task.id} style={{ gap: 8 }}>
            <ChecklistItem
              type={task.type}
              title={title}
              detail={taskDetail(task, log, i18n, live)}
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
              }}
              onPress={onPress}
              onIncrement={() => run(() => stepCounter(task.id, dayKey, 1))}
              onDecrement={() => run(() => stepCounter(task.id, dayKey, -1))}
              onTimer={() => run(() => toggleTimer(task.id, dayKey))}
            />
            {index === firstReadingIndex ? exerciseSection : null}
            {showMaterials ? (
              <MaterialList
                key={`${dayKey}:${task.id}`}
                dayKey={dayKey}
                taskId={task.id}
                editable={editable}
              />
            ) : null}
          </View>
        );
      })}
      {firstReadingIndex === -1 ? exerciseSection : null}
    </Section>
  );
}
