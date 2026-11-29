import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  Banner,
  Button,
  Card,
  EmptyState,
  ProgressRing,
  Row,
  Screen,
  ScreenTitle,
  Stat,
  Text,
  TextField,
} from '@/components';
import { DayChecklist, useActionFeedback } from '@/features/DayChecklist';
import { MILESTONES } from '@/features/milestones';
import { useGate } from '@/features/useGate';
import { useI18n } from '@/i18n';
import { useAppStore, useUnlocked } from '@/state/appStore';
import { useTheme } from '@/theme';

function DayNote({ dayKey }: { dayKey: string }) {
  const { t } = useI18n();
  const note = useAppStore((s) => s.notes.find((n) => n.dayKey === dayKey)?.text ?? '');
  const saveDayNote = useAppStore((s) => s.saveDayNote);
  const unlocked = useUnlocked('checkIn');
  const feedback = useActionFeedback();
  const [draft, setDraft] = useState(note);
  return (
    <TextField
      label={t('today.noteLabel')}
      placeholder={t('today.notePlaceholder')}
      value={draft}
      onChangeText={setDraft}
      editable={unlocked}
      multiline
      maxLength={2000}
      onBlur={() => {
        if (draft !== note) void saveDayNote(dayKey, draft).then(feedback);
      }}
    />
  );
}

export default function Today() {
  const i18n = useI18n();
  const { t, tp } = i18n;
  const theme = useTheme();
  const gate = useGate();
  const feedback = useActionFeedback();
  const attempt = useAppStore((s) => s.attempt);
  const attempts = useAppStore((s) => s.attempts);
  const evaluation = useAppStore((s) => s.evaluation);
  const logs = useAppStore((s) => s.logs);
  const settings = useAppStore((s) => s.settings);
  const entitlement = useAppStore((s) => s.entitlement);
  const healthSyncing = useAppStore((s) => s.healthSyncing);
  const syncHealth = useAppStore((s) => s.syncHealth);
  const startNow = useAppStore((s) => s.startNow);
  const tick = useAppStore((s) => s.tick);
  const unlocked = useUnlocked('checkIn');

  useFocusEffect(
    useCallback(() => {
      tick();
      void syncHealth();
    }, [tick, syncHealth]),
  );

  // No attempt in progress: celebrate a finished one or invite a new start.
  if (!attempt || !evaluation) {
    const last = attempts[0];
    if (last?.status === 'completed') {
      return (
        <Screen edgeTop>
          <ScreenTitle
            eyebrow={i18n.localize(last.definition.name)}
            title={t('today.completedTitle')}
          />
          <Card tone="accentMuted">
            <View style={{ gap: theme.space.md }}>
              <Text variant="display" color="accent">
                {last.definition.durationDays}
              </Text>
              <Text variant="body">
                {t('today.completedBody', { days: last.definition.durationDays })}
              </Text>
              <Button
                label={t('today.shareFinish')}
                icon="square.and.arrow.up"
                onPress={() =>
                  router.push({ pathname: '/share', params: { kind: 'grid', attemptId: last.id } })
                }
              />
            </View>
          </Card>
          <Button
            label={t('today.startAnother')}
            onPress={() => router.push('/challenges')}
            block
            variant="secondary"
          />
        </Screen>
      );
    }
    return (
      <Screen edgeTop>
        <ScreenTitle title={t('tabs.today')} />
        <EmptyState
          icon="flag.checkered"
          title={t('today.emptyTitle')}
          body={t('today.emptyBody')}
          actionLabel={t('today.emptyAction')}
          onAction={() => router.push('/challenges')}
        />
      </Screen>
    );
  }

  const name = i18n.localize(attempt.definition.name);
  const eyebrow = t('today.eyebrow', { name, number: attempt.attemptNumber });
  const today = evaluation.today;
  const dayEndLabel = i18n.formatMinutes(settings.dayEndMinutes);

  const trialBanner =
    entitlement.kind === 'trial_active' ? (
      <Banner
        icon="clock"
        title={tp('trial.daysLeft', entitlement.daysLeft)}
        body={t('trial.bannerBody')}
        actionLabel={t('trial.unlock')}
        onAction={() => router.push({ pathname: '/paywall', params: { reason: 'banner' } })}
        tone={entitlement.showNotice ? 'accent' : 'neutral'}
      />
    ) : entitlement.kind === 'trial_expired' ? (
      <Banner
        icon="lock.fill"
        title={t('trial.expiredTitle')}
        body={t('trial.expiredBody')}
        actionLabel={t('trial.unlock')}
        onAction={() => router.push({ pathname: '/paywall', params: { reason: 'locked' } })}
        tone="accent"
      />
    ) : null;

  const clockBanner =
    evaluation.clockWarnings.length > 0 ? (
      <Banner
        icon="clock.badge.exclamationmark"
        title={t('clock.warningTitle')}
        body={t('clock.warningBody')}
        tone="warning"
      />
    ) : null;

  if (evaluation.status === 'scheduled') {
    return (
      <Screen edgeTop>
        <ScreenTitle eyebrow={eyebrow} title={tp('today.startsIn', evaluation.daysUntilStart)} />
        {trialBanner}
        <Card>
          <View style={{ gap: theme.space.md }}>
            <Text variant="body">
              {t('today.scheduledBody', { date: i18n.formatDay(evaluation.startDayKey, 'long') })}
            </Text>
            <Button
              label={t('today.startNow')}
              onPress={() => gate('startAttempt', () => void startNow().then(feedback))}
            />
          </View>
        </Card>
      </Screen>
    );
  }

  if (evaluation.status === 'failed' && evaluation.failedOn) {
    return (
      <Screen edgeTop>
        <ScreenTitle eyebrow={eyebrow} title={t('today.failedTitle')} />
        <Card>
          <View style={{ gap: theme.space.md }}>
            <Text variant="body">
              {t('today.failedBody', {
                day: evaluation.failedOn.dayNumber,
                date: i18n.formatDay(evaluation.failedOn.dayKey, 'long'),
              })}
            </Text>
            <Button label={t('today.failedAction')} onPress={() => router.push('/restart')} block />
          </View>
        </Card>
        {clockBanner}
      </Screen>
    );
  }

  const ratio = today ? today.completedRequired / Math.max(1, today.requiredCount) : 0;
  const dayDone = Boolean(today?.passed);
  const milestone = MILESTONES.find((m) => m === evaluation.dayNumber && dayDone);

  return (
    <Screen
      edgeTop
      refreshing={healthSyncing}
      onRefresh={settings.healthEnabled ? () => void syncHealth() : undefined}
    >
      <ScreenTitle eyebrow={eyebrow} title={i18n.formatDay(evaluation.todayKey, 'long')} />
      {trialBanner}
      {clockBanner}

      <Card>
        <Row gap="lg">
          <ProgressRing
            progress={ratio}
            color={dayDone ? 'success' : 'accent'}
            accessibilityLabel={t('today.ringLabel', {
              done: today?.completedRequired ?? 0,
              total: today?.requiredCount ?? 0,
              day: evaluation.dayNumber,
              duration: evaluation.durationDays,
            })}
          >
            <Text variant="label" color="textMuted">
              {t('today.day')}
            </Text>
            <Text variant="display">{evaluation.dayNumber}</Text>
            <Text variant="caption" color="textMuted">
              {t('today.ofDuration', { duration: evaluation.durationDays })}
            </Text>
          </ProgressRing>
          <View style={{ flex: 1, gap: theme.space.md }}>
            <Stat value={String(evaluation.currentStreak)} label={t('today.streak')} />
            <Stat
              value={`${today?.completedRequired ?? 0}/${today?.requiredCount ?? 0}`}
              label={t('today.doneToday')}
              color={dayDone ? 'success' : 'text'}
            />
            {evaluation.missesAllowed > 0 ? (
              <Stat
                value={String(evaluation.missesAllowed - evaluation.missesUsed)}
                label={t('today.graceLeft')}
              />
            ) : null}
          </View>
        </Row>
      </Card>

      {dayDone ? (
        <Card tone="accentMuted">
          <View style={{ gap: theme.space.sm }}>
            <Text variant="heading">
              {evaluation.finishesToday
                ? t('today.finalDayDone')
                : t('today.dayDoneTitle', { day: evaluation.dayNumber })}
            </Text>
            <Text variant="callout" color="textMuted">
              {evaluation.finishesToday
                ? t('today.finalDayBody', { time: dayEndLabel })
                : t('today.dayDoneBody')}
            </Text>
            {milestone ? (
              <Button
                label={t('today.shareMilestone', { day: milestone })}
                icon="square.and.arrow.up"
                size="small"
                onPress={() =>
                  router.push({
                    pathname: '/share',
                    params: { kind: 'milestone', day: String(milestone) },
                  })
                }
              />
            ) : null}
          </View>
        </Card>
      ) : (
        <Text variant="caption" color="textMuted">
          {t('today.dayEndsAt', { time: dayEndLabel })}
        </Text>
      )}

      <DayChecklist tasks={attempt.definition.tasks} day={today} logs={logs} editable={unlocked} />
      {/* Keyed by day so the draft resets when the day rolls over. */}
      {today ? <DayNote key={today.dayKey} dayKey={today.dayKey} /> : null}
    </Screen>
  );
}
