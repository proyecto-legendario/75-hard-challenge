import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Screen, Text, TextField } from '@/components';
import { useActionFeedback } from '@/features/DayChecklist';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

/** Editor for a note-type task on a given day. */
export default function NoteEditor() {
  const i18n = useI18n();
  const { t } = i18n;
  const feedback = useActionFeedback();
  const { dayKey, taskId } = useLocalSearchParams<{ dayKey: string; taskId: string }>();
  const task = useAppStore((s) => s.attempt?.definition.tasks.find((x) => x.id === taskId));
  const existing = useAppStore(
    (s) => s.logs.find((l) => l.dayKey === dayKey && l.taskId === taskId)?.text ?? '',
  );
  const setTaskValue = useAppStore((s) => s.setTaskValue);
  const [text, setText] = useState(existing);
  const [saving, setSaving] = useState(false);

  if (!task || !dayKey) {
    return (
      <Screen>
        <Text variant="body" color="textMuted">
          {t('error.notFound')}
        </Text>
      </Screen>
    );
  }

  const save = async () => {
    setSaving(true);
    const result = await setTaskValue(task.id, dayKey, 0, text.trim());
    setSaving(false);
    feedback(result);
    if (result.ok) router.back();
  };

  return (
    <Screen
      footer={
        <Button label={t('common.save')} onPress={() => void save()} loading={saving} block />
      }
    >
      <Text variant="label" color="textMuted">
        {i18n.formatDay(dayKey, 'long')}
      </Text>
      <Text variant="heading">{i18n.localize(task.title)}</Text>
      {task.description ? (
        <Text variant="callout" color="textMuted">
          {i18n.localize(task.description)}
        </Text>
      ) : null}
      <TextField
        label={t('note.label')}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        maxLength={2000}
      />
    </Screen>
  );
}
