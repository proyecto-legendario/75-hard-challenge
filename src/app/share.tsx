import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Screen, ShareCard, Text, type ShareCardContent } from '@/components';
import { APP_CONFIG } from '@/config/app';
import { diffDays } from '@/engine/dayKey';
import type { AttemptEvaluation } from '@/engine/types';
import { isUnlocked } from '@/entitlement/machine';
import GridSharePaywall from '@/features/GridSharePaywall';
import { materialsInEvaluationWindow, topGenres } from '@/features/readingLog';
import { useI18n } from '@/i18n';
import { photoUri } from '@/services/photos';
import { shareView } from '@/services/share';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

type Params = {
  /** milestone | grid | photo | compare */
  kind?: string;
  day?: string;
  attemptId?: string;
  photoId?: string;
  beforeId?: string;
  afterId?: string;
};

/**
 * Share-card composer: a visible, scaled preview of the exact view that is
 * rendered to PNG for the iOS share sheet.
 */
export default function Share() {
  const params = useLocalSearchParams<Params>();
  const entitlement = useAppStore((s) => s.entitlement);
  if (params.kind === 'grid' && !isUnlocked(entitlement, 'share')) {
    return <GridSharePaywall />;
  }
  return <SharePreview params={params} />;
}

function SharePreview({ params }: { params: Params }) {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const current = useAppStore((s) => s.evaluation);
  const currentAttempt = useAppStore((s) => s.attempt);
  const attempts = useAppStore((s) => s.attempts);
  const photos = useAppStore((s) => s.photos);
  const materials = useAppStore((s) => s.materials);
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

  const dayOf = (attemptId: string, dayKey: string) => {
    const start = attempts.find((a) => a.id === attemptId)?.startDayKey ?? dayKey;
    return diffDays(start, dayKey) + 1;
  };

  const buildContent = (): ShareCardContent | null => {
    if (params.kind === 'photo') {
      const p = photos.find((x) => x.id === params.photoId);
      const a = attempts.find((x) => x.id === p?.attemptId);
      if (!p || !a) return null;
      return {
        kind: 'photo',
        eyebrow: i18n.localize(a.definition.name),
        title: t('share.photoTitle', { day: dayOf(a.id, p.dayKey) }),
        uri: photoUri(p.fileName),
      };
    }
    if (params.kind === 'compare') {
      const before = photos.find((x) => x.id === params.beforeId);
      const after = photos.find((x) => x.id === params.afterId);
      if (!before || !after) return null;
      const from = dayOf(before.attemptId, before.dayKey);
      const to = dayOf(after.attemptId, after.dayKey);
      return {
        kind: 'compare',
        eyebrow: t('compare.title'),
        title: t('compare.shareTitle', { from, to }),
        before: { uri: photoUri(before.fileName), label: t('photos.dayShort', { day: from }) },
        after: { uri: photoUri(after.fileName), label: t('photos.dayShort', { day: to }) },
      };
    }

    const evaluation = params.attemptId ? archived?.evaluation : current;
    const name = params.attemptId
      ? archived?.name
      : currentAttempt
        ? i18n.localize(currentAttempt.definition.name)
        : '';
    if (!evaluation || !name) return null;
    const stats = [
      { label: t('progress.daysDone'), value: String(evaluation.creditedDays) },
      { label: t('progress.bestStreak'), value: String(evaluation.bestStreak) },
    ];
    const day = Number(params.day);
    if (params.kind === 'milestone') {
      if (!Number.isInteger(day) || day < 1 || day > evaluation.durationDays) return null;
      return {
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
        stats,
      };
    }
    if (params.kind !== 'grid') return null;
    const attemptId = params.attemptId ?? currentAttempt?.id;
    const genres = attemptId
      ? topGenres(materialsInEvaluationWindow(materials, attemptId, evaluation))
      : [];
    return {
      kind: 'grid',
      eyebrow: name,
      title: t('share.gridTitle', {
        done: evaluation.creditedDays,
        total: evaluation.durationDays,
      }),
      cells: evaluation.timeline,
      ...(genres.length > 0
        ? { topGenres: { label: t('share.topGenres'), items: genres.map((g) => g.genre) } }
        : {}),
      stats,
    };
  };

  const content = buildContent();
  if (!content) {
    return (
      <Screen>
        <EmptyState icon="square.and.arrow.up" title={t('share.nothing')} />
      </Screen>
    );
  }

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
