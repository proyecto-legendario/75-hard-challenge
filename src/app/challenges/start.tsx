import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { findDifficulty } from '@/challenges/schema';
import { Banner, Button, ChoiceCard, EmptyState, Screen, Section, Text } from '@/components';
import { addDays } from '@/engine/dayKey';
import { useActionFeedback } from '@/features/DayChecklist';
import { useI18n } from '@/i18n';
import { nowMs } from '@/services/clock';
import { todayKeyFor, useAppStore } from '@/state/appStore';

export default function StartChallenge() {
  const i18n = useI18n();
  const { t } = i18n;
  const feedback = useActionFeedback();
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useAppStore((s) => s.challenges.find((c) => c.id === id));
  const attempt = useAppStore((s) => s.attempt);
  const settings = useAppStore((s) => s.settings);
  const startAttempt = useAppStore((s) => s.startAttempt);
  const [difficultyId, setDifficultyId] = useState(
    attempt?.challengeId === id ? attempt.difficulty.id : challenge?.definition.defaultDifficultyId,
  );
  const [offset, setOffset] = useState<0 | 1>(0);
  const [busy, setBusy] = useState(false);

  if (!challenge) {
    return (
      <Screen>
        <EmptyState icon="questionmark.folder" title={t('error.notFound')} />
      </Screen>
    );
  }
  const def = challenge.definition;
  const todayKey = todayKeyFor(settings, nowMs());
  const rules = findDifficulty(def, difficultyId);

  const start = async () => {
    setBusy(true);
    const result = await startAttempt({
      challengeId: challenge.id,
      difficultyId: rules.id,
      startDayKey: addDays(todayKey, offset),
    });
    setBusy(false);
    feedback(result);
    if (result.ok) router.dismissTo('/today');
  };

  return (
    <Screen
      footer={
        <Button label={t('start.action')} onPress={() => void start()} loading={busy} block />
      }
    >
      <Text variant="title">{i18n.localize(def.name)}</Text>
      {attempt ? (
        <Banner icon="archivebox" title={t('start.replaceTitle')} body={t('start.replaceBody')} />
      ) : null}
      {def.difficulties.length > 1 ? (
        <Section title={t('start.difficulty')}>
          {def.difficulties.map((d) => (
            <ChoiceCard
              key={d.id}
              title={i18n.localize(d.name)}
              subtitle={i18n.localize(d.description)}
              selected={d.id === rules.id}
              onPress={() => setDifficultyId(d.id)}
            />
          ))}
        </Section>
      ) : null}
      <Section title={t('start.when')}>
        <ChoiceCard
          title={t('onboarding.startToday')}
          subtitle={i18n.formatDay(todayKey, 'long')}
          selected={offset === 0}
          onPress={() => setOffset(0)}
        />
        <ChoiceCard
          title={t('onboarding.startTomorrow')}
          subtitle={i18n.formatDay(addDays(todayKey, 1), 'long')}
          selected={offset === 1}
          onPress={() => setOffset(1)}
        />
      </Section>
    </Screen>
  );
}
