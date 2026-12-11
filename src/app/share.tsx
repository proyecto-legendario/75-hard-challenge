import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';

import {
  Button,
  EmptyState,
  Screen,
  SegmentedControl,
  ShareCard,
  Text,
  type ShareCardContent,
} from '@/components';
import { ShareTransparencyPreview, type GridShareDesignId } from '@/components/GridShareDesign';
import { APP_CONFIG } from '@/config/app';
import { diffDays } from '@/engine/dayKey';
import { isUnlocked } from '@/entitlement/machine';
import { calculateAttemptInsights } from '@/features/attemptInsights';
import { useI18n } from '@/i18n';
import { photoUri, pickPhoto } from '@/services/photos';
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
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const current = useAppStore((s) => s.evaluation);
  const currentLogs = useAppStore((s) => s.logs);
  const currentAttempt = useAppStore((s) => s.attempt);
  const gridUnlocked = useAppStore((s) => isUnlocked(s.entitlement, 'share'));
  const attempts = useAppStore((s) => s.attempts);
  const photos = useAppStore((s) => s.photos);
  const materials = useAppStore((s) => s.materials);
  const loadAttemptDetail = useAppStore((s) => s.loadAttemptDetail);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [sharing, setSharing] = useState(false);
  const [design, setDesign] = useState<GridShareDesignId>('classic');
  const [backgroundPhoto, setBackgroundPhoto] = useState<string>();
  const [loadedBackground, setLoadedBackground] = useState<string>();
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [gridAttemptId] = useState(() => params.attemptId ?? currentAttempt?.id);
  const [archived, setArchived] = useState<Awaited<ReturnType<typeof loadAttemptDetail>>>(null);
  const requestedId =
    params.kind === 'grid' ? (gridAttemptId ?? currentAttempt?.id) : params.attemptId;
  const useCurrent = !requestedId || requestedId === currentAttempt?.id;

  useEffect(() => {
    if (useCurrent || !requestedId) return;
    let active = true;
    void loadAttemptDetail(requestedId).then((detail) => {
      if (active) setArchived(detail);
    });
    return () => {
      active = false;
    };
  }, [requestedId, useCurrent, loadAttemptDetail]);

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

    const detail = archived?.attempt.id === requestedId ? archived : null;
    const evaluation = useCurrent ? current : detail?.evaluation;
    const attempt = useCurrent ? currentAttempt : detail?.attempt;
    if (!evaluation || !attempt) return null;
    const name = i18n.localize(attempt.definition.name);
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
    const { averageWaterLiters, totalPages, topGenres } = calculateAttemptInsights(
      attempt,
      evaluation,
      useCurrent ? currentLogs : (detail?.logs ?? []),
      materials,
    );
    const recapHeadline =
      evaluation.status === 'completed'
        ? t('share.recapComplete')
        : evaluation.creditedDays * 2 >= evaluation.durationDays
          ? t('share.recapHalfway')
          : undefined;
    const streak = design === 'recap' ? evaluation.bestStreak : evaluation.currentStreak;
    return {
      kind: 'grid',
      design,
      eyebrow: name,
      completed: i18n.formatNumber(evaluation.creditedDays),
      goal: t('share.gridGoal', { total: i18n.formatNumber(evaluation.durationDays) }),
      headline: design === 'recap' ? recapHeadline : undefined,
      cells: evaluation.timeline,
      streak: {
        label: t(design === 'recap' ? 'progress.bestStreak' : 'progress.currentStreak'),
        value: i18n.formatNumber(streak),
      },
      water:
        averageWaterLiters === null
          ? undefined
          : {
              label: t('insights.waterAverage'),
              value: t('insights.waterValue', { liters: i18n.formatNumber(averageWaterLiters) }),
            },
      ...(topGenres.length > 0
        ? {
            topGenres: {
              label: t('insights.topGenres'),
              items: topGenres.map(({ genre }) => genre),
              pages:
                totalPages === null
                  ? undefined
                  : { label: t('insights.totalPages'), value: i18n.formatNumber(totalPages) },
            },
          }
        : {}),
      photoUri: design === 'overlay' ? backgroundPhoto : undefined,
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
  const isGrid = content.kind === 'grid';
  const isOverlay = isGrid && content.design === 'overlay';
  const transparent = isOverlay && !backgroundPhoto;
  const onShare = async () => {
    if (isGrid && !isUnlocked(useAppStore.getState().entitlement, 'share')) {
      router.push({ pathname: '/paywall' });
      return;
    }
    setSharing(true);
    try {
      await shareView(ref, t('share.title'), transparent);
    } catch {
      Alert.alert(t('error.title'), t('share.failed'));
    } finally {
      setSharing(false);
    }
  };

  const setPhoto = (uri?: string) => {
    setLoadedBackground(undefined);
    setBackgroundPhoto(uri);
  };

  const onPickPhoto = async () => {
    setPickingPhoto(true);
    try {
      const result = await pickPhoto('library');
      if (result.kind === 'picked' && result.uri !== backgroundPhoto) setPhoto(result.uri);
    } catch {
      Alert.alert(t('error.title'), t('share.failed'));
    } finally {
      setPickingPhoto(false);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={t(isGrid && !gridUnlocked ? 'progress.unlockGridShare' : 'share.action')}
          icon="square.and.arrow.up"
          loading={sharing}
          disabled={pickingPhoto || (isOverlay && backgroundPhoto !== loadedBackground)}
          onPress={() => void onShare()}
          block
        />
      }
    >
      {isGrid ? (
        <SegmentedControl
          accessibilityLabel={t('share.designLabel')}
          options={[
            { value: 'classic', label: t('share.designClassic') },
            { value: 'recap', label: t('share.designRecap') },
            { value: 'overlay', label: t('share.designOverlay') },
          ]}
          value={design}
          onChange={(next) => {
            if (next === design || sharing || pickingPhoto) return;
            setLoadedBackground(undefined);
            setDesign(next);
          }}
        />
      ) : null}
      <View style={{ alignItems: 'center', height: theme.sizes.shareCardHeight * scale }}>
        <View style={{ transform: [{ scale }], transformOrigin: 'top' }}>
          {transparent ? <ShareTransparencyPreview /> : null}
          <ShareCard
            ref={ref}
            content={content}
            brand={APP_CONFIG.displayName}
            accessibilityLabel={t('share.previewLabel')}
            onBackgroundLoad={() => setLoadedBackground(backgroundPhoto)}
            onBackgroundError={() => {
              setPhoto();
              Alert.alert(t('error.title'), t('share.failed'));
            }}
          />
        </View>
      </View>
      {isOverlay ? (
        <View style={{ gap: theme.space.sm }}>
          {!backgroundPhoto ? (
            <Text variant="caption" color="textMuted" align="center">
              {t('share.overlayHint')}
            </Text>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: theme.space.sm,
            }}
          >
            <Button
              label={t(
                backgroundPhoto ? 'share.replaceBackgroundPhoto' : 'share.chooseBackgroundPhoto',
              )}
              size="small"
              variant="secondary"
              loading={pickingPhoto}
              disabled={sharing}
              onPress={() => void onPickPhoto()}
            />
            {backgroundPhoto ? (
              <Button
                label={t('share.removeBackgroundPhoto')}
                size="small"
                variant="ghost"
                disabled={pickingPhoto || sharing}
                onPress={() => setPhoto()}
              />
            ) : null}
          </View>
        </View>
      ) : null}
      <Text variant="caption" color="textMuted" align="center">
        {t('share.privacyNote')}
      </Text>
    </Screen>
  );
}
