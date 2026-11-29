import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Screen, ShareCard, Text, type ShareCardContent } from '@/components';
import { APP_CONFIG } from '@/config/app';
import type { AttemptEvaluation } from '@/engine/types';
import { useI18n } from '@/i18n';
import { shareView } from '@/services/share';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

/** Share-card composer: live preview, then PNG to the iOS share sheet. */
export default function Share() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ kind?: string; day?: string; attemptId?: string }>();
  const current = useAppStore((s) => s.evaluation);
  const currentAttempt = useAppStore((s) => s.attempt);
  const loadAttemptDetail = useAppStore((s) => s.loadAttemptDetail);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [sharing, setSharing] = useState(false);
  const [archived, setArchived] = useState<{ evaluation: AttemptEvaluation; name: string } | null>(
    null,
  );

  useEffect(() => {
    if (!params.attemptId) return;
    void loadAttemptDetail(params.attemptId).then((d) => {
      if (d)
        setArchived({ evaluation: d.evaluation, name: i18n.localize(d.attempt.definition.name) });
    });
  }, [params.attemptId, loadAttemptDetail, i18n]);

  const evaluation = params.attemptId ? archived?.evaluation : current;
  const name = params.attemptId
    ? archived?.name
    : currentAttempt
      ? i18n.localize(currentAttempt.definition.name)
      : '';
  if (!evaluation || !name) {
    return (
      <Screen>
        <EmptyState icon="square.and.arrow.up" title={t('share.nothing')} />
      </Screen>
    );
  }

  const stats = [
    { label: t('progress.daysDone'), value: String(evaluation.creditedDays) },
    { label: t('progress.bestStreak'), value: String(evaluation.bestStreak) },
  ];
  const day = Number(params.day);
  const content: ShareCardContent =
    params.kind === 'milestone' && Number.isFinite(day)
      ? {
          kind: 'milestone',
          eyebrow: name,
          dayNumber: day,
          ofLabel: t('today.ofDuration', { duration: evaluation.durationDays }),
          headline:
            day === 1
              ? t('share.day1')
              : day >= evaluation.durationDays
                ? t('share.finish')
                : t('share.milestone', { day }),
          cells: evaluation.timeline,
          stats,
        }
      : {
          kind: 'grid',
          eyebrow: name,
          title: t('share.gridTitle', {
            done: evaluation.creditedDays,
            total: evaluation.durationDays,
          }),
          cells: evaluation.timeline,
          stats,
        };

  const scale = Math.min(1, (width - theme.space.lg * 2) / theme.sizes.shareCardWidth);
  const onShare = async () => {
    setSharing(true);
    try {
      await shareView(ref, t('share.title'));
    } catch {
      Alert.alert(t('error.title'), t('share.failed'));
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={t('share.action')}
          icon="square.and.arrow.up"
          loading={sharing}
          onPress={() => void onShare()}
          block
        />
      }
    >
      <View style={{ alignItems: 'center', height: theme.sizes.shareCardHeight * scale }}>
        <View style={{ transform: [{ scale }], transformOrigin: 'top' }}>
          <ShareCard
            ref={ref}
            content={content}
            brand={APP_CONFIG.displayName}
            accessibilityLabel={t('share.previewLabel')}
          />
        </View>
      </View>
      <Text variant="caption" color="textMuted" align="center">
        {t('share.privacyNote')}
      </Text>
    </Screen>
  );
}
