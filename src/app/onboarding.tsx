import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { findDifficulty } from '@/challenges/schema';
import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import {
  Button,
  Card,
  ChoiceCard,
  ListRow,
  Row,
  Screen,
  ScreenTitle,
  SegmentedControl,
  Spacer,
  Text,
  TimeField,
} from '@/components';
import { APP_CONFIG } from '@/config/app';
import { addDays } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { nowMs } from '@/services/clock';
import { requestNotificationPermission } from '@/services/notifications';
import { formatTime, parseTime } from '@/services/reminderPlan';
import {
  DEFAULT_REMINDER_PREFERENCES,
  getReminderCategories,
  type ReminderLevel,
} from '@/services/reminderPreferences';
import { ReminderLevels, reminderCategoryLabels } from '@/components/ReminderLevels';
import { todayKeyFor, useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const STEPS = 4;
const DAY_END_CHOICES = [0, 60, 120, 180] as const;

/**
 * First run, designed to finish in under a minute: every step has a sensible
 * default preselected, so it is four taps of "Continue" at minimum.
 */
export default function Onboarding() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [challengeId, setChallengeId] = useState(BUILTIN_TEMPLATES[0]!.id);
  const challenge = BUILTIN_TEMPLATES.find((c) => c.id === challengeId) ?? BUILTIN_TEMPLATES[0]!;
  const [difficultyId, setDifficultyId] = useState(challenge.defaultDifficultyId);
  const [startOffset, setStartOffset] = useState<0 | 1>(0);
  const [dayEnd, setDayEnd] = useState<number>(settings.dayEndMinutes);
  const [eodReminder, setEodReminder] = useState(true);
  const [morningReminder, setMorningReminder] = useState(true);
  const [morningMinutes, setMorningMinutes] = useState(7 * 60);
  const [level, setLevel] = useState<ReminderLevel>('basic');
  const [busy, setBusy] = useState(false);

  const todayKey = useMemo(
    () => todayKeyFor({ ...settings, dayEndMinutes: dayEnd }, nowMs()),
    [settings, dayEnd],
  );

  const pickChallenge = (id: string) => {
    setChallengeId(id);
    const next = BUILTIN_TEMPLATES.find((c) => c.id === id);
    if (next) setDifficultyId(next.defaultDifficultyId);
  };

  const finish = async (chosenLevel = level) => {
    if (busy) return;
    setBusy(true);
    try {
      if (
        chosenLevel === 'general' ||
        (chosenLevel === 'activity' && getReminderCategories(challenge).length > 0) ||
        (chosenLevel === 'basic' && (eodReminder || morningReminder))
      ) {
        await requestNotificationPermission();
      }
      await updateSettings({ dayEndMinutes: dayEnd });
      const result = await completeOnboarding({
        challengeId,
        difficultyId,
        startDayKey: addDays(todayKey, startOffset),
        reminderPreferences: { ...DEFAULT_REMINDER_PREFERENCES, level: chosenLevel },
        endOfDayReminder: eodReminder,
        morningReminderTime: morningReminder ? formatTime(morningMinutes) : null,
      });
      if (result.ok) router.replace('/today');
    } finally {
      setBusy(false);
    }
  };

  const next = () => (step < STEPS - 1 ? setStep(step + 1) : void finish());
  const rules = findDifficulty(challenge, difficultyId);

  return (
    <Screen
      edgeTop
      footer={
        <>
          <Button
            label={step < STEPS - 1 ? t('common.continue') : t('onboarding.begin')}
            onPress={next}
            loading={busy}
            block
          />
          {step === 3 ? (
            <Button
              label={t('reminders.skip')}
              variant="ghost"
              disabled={busy}
              onPress={() => void finish('off')}
              block
            />
          ) : null}
        </>
      }
    >
      <Row>
        {step > 0 ? (
          <Button
            label={t('common.back')}
            variant="ghost"
            size="small"
            onPress={() => setStep(step - 1)}
          />
        ) : (
          <Text variant="label" color="accent">
            {APP_CONFIG.displayName}
          </Text>
        )}
        <Spacer />
        <View
          accessible
          accessibilityLabel={t('onboarding.stepOf', { step: step + 1, total: STEPS })}
          style={{ flexDirection: 'row', gap: theme.space.xs }}
        >
          {Array.from({ length: STEPS }, (_, i) => (
            <View
              key={i}
              style={{
                width: i === step ? theme.space.xl : theme.space.sm,
                height: theme.space.sm,
                borderRadius: theme.radii.pill,
                backgroundColor: i <= step ? theme.colors.accent : theme.colors.border,
              }}
            />
          ))}
        </View>
      </Row>

      {step === 0 ? (
        <>
          <ScreenTitle eyebrow={t('onboarding.step1Eyebrow')} title={t('onboarding.step1Title')} />
          <Text variant="callout" color="textMuted">
            {t('onboarding.step1Body')}
          </Text>
          {BUILTIN_TEMPLATES.map((c) => (
            <ChoiceCard
              key={c.id}
              title={i18n.localize(c.name)}
              meta={i18n.tp('common.tasks', c.tasks.length)}
              subtitle={i18n.localize(c.description)}
              selected={c.id === challengeId}
              onPress={() => pickChallenge(c.id)}
            />
          ))}
          <Text variant="caption" color="textMuted">
            {t('onboarding.customLater')}
          </Text>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <ScreenTitle eyebrow={i18n.localize(challenge.name)} title={t('onboarding.step2Title')} />
          {challenge.difficulties.map((d) => (
            <ChoiceCard
              key={d.id}
              title={i18n.localize(d.name)}
              subtitle={i18n.localize(d.description)}
              meta={
                d.id === challenge.defaultDifficultyId ? t('onboarding.recommended') : undefined
              }
              selected={d.id === difficultyId}
              onPress={() => setDifficultyId(d.id)}
            />
          ))}
          <Text variant="caption" color="textMuted">
            {t('onboarding.difficultyLater')}
          </Text>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <ScreenTitle eyebrow={i18n.localize(rules.name)} title={t('onboarding.step3Title')} />
          <ChoiceCard
            title={t('onboarding.startToday')}
            subtitle={i18n.formatDay(todayKey, 'long')}
            selected={startOffset === 0}
            onPress={() => setStartOffset(0)}
          />
          <ChoiceCard
            title={t('onboarding.startTomorrow')}
            subtitle={i18n.formatDay(addDays(todayKey, 1), 'long')}
            selected={startOffset === 1}
            onPress={() => setStartOffset(1)}
          />
          <Card>
            <View style={{ gap: theme.space.md }}>
              <Text variant="bodyStrong">{t('onboarding.dayEndTitle')}</Text>
              <Text variant="caption" color="textMuted">
                {t('onboarding.dayEndBody')}
              </Text>
              <SegmentedControl
                accessibilityLabel={t('onboarding.dayEndTitle')}
                value={String(dayEnd)}
                onChange={(v) => setDayEnd(Number(v))}
                options={DAY_END_CHOICES.map((m) => ({
                  value: String(m),
                  label: i18n.formatMinutes(m),
                }))}
              />
            </View>
          </Card>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <ScreenTitle eyebrow={t('onboarding.step4Eyebrow')} title={t('onboarding.step4Title')} />
          <Text variant="callout" color="textMuted">
            {t('onboarding.step4Body')}
          </Text>
          <ReminderLevels level={level} onChange={setLevel} />
          {level === 'basic' ? (
            <Card padding="none">
              <ListRow
                title={t('onboarding.eodReminder')}
                subtitle={t('onboarding.eodReminderBody', {
                  time: i18n.formatMinutes(
                    dayEnd - APP_CONFIG.notifications.defaultEndOfDayLeadMinutes,
                  ),
                })}
                toggle={{ value: eodReminder, onChange: setEodReminder }}
              />
              <ListRow
                title={t('onboarding.morningReminder')}
                subtitle={t('onboarding.morningReminderBody')}
                toggle={{ value: morningReminder, onChange: setMorningReminder }}
              />
              {morningReminder ? (
                <View style={{ paddingHorizontal: theme.space.lg, paddingBottom: theme.space.sm }}>
                  <TimeField
                    label={t('onboarding.morningTime')}
                    minutes={morningMinutes}
                    onChange={setMorningMinutes}
                  />
                </View>
              ) : null}
            </Card>
          ) : null}
          {level === 'general' ? (
            <Text variant="callout" color="textMuted">
              {DEFAULT_REMINDER_PREFERENCES.general
                .map((time) => i18n.formatMinutes(parseTime(time)!))
                .join(' · ')}
            </Text>
          ) : null}
          {level === 'activity' ? (
            <Card padding="none">
              {getReminderCategories(challenge).map((category) => (
                <ListRow
                  key={category}
                  title={t(reminderCategoryLabels[category])}
                  subtitle={DEFAULT_REMINDER_PREFERENCES.activity[category]
                    .map((time) => i18n.formatMinutes(parseTime(time)!))
                    .join(' · ')}
                />
              ))}
            </Card>
          ) : null}
          <Text variant="caption" color="textMuted">
            {t('onboarding.permissionNote')}
          </Text>
        </>
      ) : null}
    </Screen>
  );
}
