import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import {
  Button,
  Card,
  ChoiceCard,
  EmptyState,
  Screen,
  ScreenTitle,
  Section,
  Text,
  TextField,
} from '@/components';
import { closeModal } from '@/features/closeModal';
import { useI18n } from '@/i18n';
import { normalizeMaterialUrl, READING_LIMITS } from '@/features/readingLog';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

export default function AddReadingMaterial() {
  const { t, localize } = useI18n();
  const theme = useTheme();
  const attempt = useAppStore((s) => s.attempt);
  const evaluation = useAppStore((s) => s.evaluation);
  const saveMaterial = useAppStore((s) => s.saveMaterial);
  const materials = useAppStore((s) => s.materials);
  const tasks = useMemo(
    () => attempt?.definition.tasks.filter((task) => task.logMaterial) ?? [],
    [attempt],
  );
  const [taskId, setTaskId] = useState(tasks.length === 1 ? tasks[0]!.id : '');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [pages, setPages] = useState('');
  const [genre, setGenre] = useState('');
  const [summary, setSummary] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const dayKey = evaluation?.todayKey;
  const unavailable = !attempt
    ? t('reading.unavailableNoAttempt')
    : evaluation?.status !== 'active' || !dayKey
      ? t('reading.unavailableDay')
      : tasks.length === 0
        ? t('reading.unavailableNoTask')
        : '';
  const invalidUrl = url.trim().length > 0 && !normalizeMaterialUrl(url).ok;
  const dayFull =
    Boolean(taskId) &&
    materials.filter(
      (m) => m.attemptId === attempt?.id && m.dayKey === dayKey && m.taskId === taskId,
    ).length >= READING_LIMITS.maxMaterialsPerTaskDay;

  const submit = async () => {
    setSubmitted(true);
    if (!attempt || !dayKey || !taskId || dayFull || !name.trim() || invalidUrl) return;
    const result = await saveMaterial({
      dayKey,
      taskId,
      name,
      url,
      pages: pages ? Number(pages) : null,
      genre,
      summary,
    });
    if (!result.ok) {
      Alert.alert(t('error.title'), t('reading.unavailableDay'));
      return;
    }
    closeModal();
  };

  return (
    <Screen>
      <ScreenTitle title={t('reading.widgetAdd')} />
      {unavailable ? (
        <EmptyState icon="book.closed.fill" title={t('library.emptyTitle')} body={unavailable} />
      ) : (
        <>
          {tasks.length > 1 ? (
            <Section title={t('reading.chooseTask')}>
              <View style={{ gap: theme.space.sm }}>
                {tasks.map((task) => (
                  <ChoiceCard
                    key={task.id}
                    title={localize(task.title)}
                    selected={taskId === task.id}
                    onPress={() => setTaskId(task.id)}
                  />
                ))}
              </View>
            </Section>
          ) : null}
          <Section title={t('reading.listLabel')}>
            <Card>
              <View style={{ gap: theme.space.md }}>
                <TextField
                  label={t('reading.name')}
                  value={name}
                  onChangeText={setName}
                  maxLength={120}
                />
                {submitted && !name.trim() ? (
                  <Text color="warning">{t('reading.nameHint')}</Text>
                ) : null}
                <TextField
                  label={t('reading.link')}
                  value={url}
                  onChangeText={setUrl}
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={2048}
                />
                {invalidUrl ? <Text color="danger">{t('reading.linkInvalid')}</Text> : null}
                <TextField
                  label={t('reading.pages')}
                  value={pages}
                  onChangeText={(v) => setPages(v.replace(/[^\d]/g, ''))}
                  keyboardType="number-pad"
                  maxLength={5}
                />
                <TextField
                  label={t('reading.genre')}
                  value={genre}
                  onChangeText={setGenre}
                  maxLength={40}
                />
                <TextField
                  label={t('reading.summary')}
                  value={summary}
                  onChangeText={setSummary}
                  multiline
                />
                {dayFull ? (
                  <Text variant="caption" color="danger">
                    {t('reading.limitReached', { count: READING_LIMITS.maxMaterialsPerTaskDay })}
                  </Text>
                ) : null}
                <Button
                  label={t('reading.submit')}
                  onPress={() => void submit()}
                  disabled={!taskId || dayFull}
                />
              </View>
            </Card>
          </Section>
        </>
      )}
    </Screen>
  );
}
