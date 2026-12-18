import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import {
  Button,
  ChoiceCard,
  LoadingState,
  Screen,
  ScreenTitle,
  Text,
  TextField,
} from '@/components';
import { logicalDayKey } from '@/engine/dayKey';
import { prepareChecklistReview, type ChecklistChange } from '@/features/dailyCheckIn';
import { useI18n } from '@/i18n';
import { now } from '@/services/clock';
import {
  dailyCheckInBridge,
  peekDailyCheckInDraft,
  type DailyCheckInDraft,
} from '@/services/dailyCheckIn';
import { useAppStore } from '@/state/appStore';

function DraftReview({ draft }: { draft: DailyCheckInDraft }) {
  const { t, localize, formatDay, locale } = useI18n();
  const attempt = useAppStore((s) => s.attempt);
  const status = useAppStore((s) => s.evaluation?.status);
  const dayEndMinutes = useAppStore((s) => s.settings.dayEndMinutes);
  const logs = useAppStore((s) => s.logs);
  const apply = useAppStore((s) => s.applyCheckIn);
  const [initial] = useState(() => ({ attempt, logs, dayEndMinutes, now: now() }));
  const [selected, setSelected] = useState<string>();
  const [completed, setCompleted] = useState(draft.operation === 'complete');
  const [amount, setAmount] = useState(draft.amount?.toString() ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const saving = useRef(false);
  const operation = draft.operation;
  const isCounter = operation === 'add' || operation === 'set';
  const tasks = initial.attempt?.definition.tasks ?? [];
  const today = logicalDayKey(initial.now, initial.dayEndMinutes);
  const draftDay = logicalDayKey(new Date(draft.createdAt), initial.dayEndMinutes);
  const eligible =
    initial.attempt &&
    attempt?.id === initial.attempt.id &&
    status === 'active' &&
    today === draftDay &&
    initial.attempt.startDayKey <= draftDay &&
    initial.attempt.createdAt <= draft.createdAt
      ? initial.attempt
      : null;

  const target = selected ? { taskId: selected } : { title: draft.title };
  const change: ChecklistChange = isCounter
    ? {
        target,
        kind: 'counter',
        operation,
        amount: /^\d+([.,]\d+)?$/.test(amount.trim()) ? Number(amount.replace(',', '.')) : NaN,
      }
    : { target, kind: 'checkbox', completed };
  const review = eligible
    ? prepareChecklistReview(
        {
          attemptId: eligible.id,
          now: initial.now,
          dayEndMinutes: initial.dayEndMinutes,
          tasks,
          logs: initial.logs,
        },
        [change],
      )
    : null;
  const item = review?.items[0];

  const finish = async (confirm: boolean) => {
    if (saving.current || (confirm && (!review || item?.status !== 'ready'))) return;
    saving.current = true;
    setBusy(true);
    setError(false);
    try {
      if (confirm && review) {
        const result = await apply(draft.id, review);
        if (!result.ok) {
          setError(true);
          return;
        }
      }
      await dailyCheckInBridge?.removeDraft(draft.id);
      if (confirm) router.replace('/(tabs)/today');
      else router.back();
    } catch {
      setError(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const resolvedTaskId = item?.status === 'ready' ? item.taskId : selected;
  const resolvedUnit = tasks.find((task) => task.id === resolvedTaskId)?.unit;
  const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const valueLabel = (value: number) =>
    isCounter ? numberFormat.format(value) : t(value ? 'checkIn.completed' : 'checkIn.incomplete');

  return (
    <Screen>
      <ScreenTitle
        eyebrow={
          eligible
            ? t('today.eyebrow', {
                name: localize(eligible.definition.name),
                number: eligible.attemptNumber,
              })
            : undefined
        }
        title={t('checkIn.title')}
      />
      {eligible ? (
        <>
          <Text>{t('checkIn.date', { day: formatDay(today, 'full') })}</Text>
          <Text>{t('checkIn.request', { task: draft.title })}</Text>
          {tasks
            .filter((task) => task.type === change.kind)
            .map((task) => (
              <ChoiceCard
                key={task.id}
                title={localize(task.title)}
                selected={resolvedTaskId === task.id}
                onPress={() => setSelected(task.id)}
              />
            ))}
          {isCounter ? (
            <TextField
              label={t(operation === 'add' ? 'checkIn.add' : 'checkIn.set')}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
          ) : (
            <>
              <ChoiceCard
                title={t('checkIn.completed')}
                selected={completed}
                onPress={() => setCompleted(true)}
              />
              <ChoiceCard
                title={t('checkIn.incomplete')}
                selected={!completed}
                onPress={() => setCompleted(false)}
              />
            </>
          )}
          {item?.status === 'ready' && (
            <Text>
              {t('checkIn.preview', {
                previous: valueLabel(item.previous),
                proposed: valueLabel(item.proposed),
              })}
              {resolvedUnit ? ` ${localize(resolvedUnit)}` : ''}
            </Text>
          )}
          <Button
            label={t('common.save')}
            disabled={busy || item?.status !== 'ready'}
            onPress={() => void finish(true)}
          />
        </>
      ) : (
        <Text>{t('checkIn.unavailable')}</Text>
      )}
      {error && <Text color="warning">{t('checkIn.saveError')}</Text>}
      <Button
        label={t('common.cancel')}
        disabled={busy}
        variant="secondary"
        onPress={() => void finish(false)}
      />
    </Screen>
  );
}

export default function CheckInScreen() {
  const { t } = useI18n();
  const [draft, setDraft] = useState<DailyCheckInDraft | null>();
  useEffect(() => {
    let active = true;
    void peekDailyCheckInDraft().then(
      (result) => {
        if (active) setDraft(result);
      },
      () => {
        if (active) setDraft(null);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  if (draft === undefined) return <LoadingState label={t('common.loading')} />;
  if (draft) return <DraftReview draft={draft} />;
  return (
    <Screen>
      <Text>{t('checkIn.unavailable')}</Text>
      <Button label={t('common.close')} onPress={() => router.back()} />
    </Screen>
  );
}
