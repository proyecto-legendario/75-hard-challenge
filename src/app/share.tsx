import { router, useLocalSearchParams } from 'expo-router';
import { createRef, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, ScrollView, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Screen, ShareCard, Text, type ShareCardContent } from '@/components';
import {
  ShareTransparencyPreview,
  isGridOverlay,
  type GridShareSet,
} from '@/components/GridShareDesign';
import { APP_CONFIG } from '@/config/app';
import { diffDays } from '@/engine/dayKey';
import { isUnlocked } from '@/entitlement/machine';
import { calculateAttemptInsights } from '@/features/attemptInsights';
import { exerciseIcons, topExercise } from '@/features/exerciseLog';
import { useI18n } from '@/i18n';
import { photoUri, pickPhoto } from '@/services/photos';
import { shareView, type ShareableRef } from '@/services/share';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const GRID_DESIGNS = ['classic', 'recap', 'overlayWhite', 'overlayBlack'] as const;

const GRID_SETS = ['original', 'abstract'] as const;
type GridCapture = `${GridShareSet}/${(typeof GRID_DESIGNS)[number]}`;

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
  const exerciseEntries = useAppStore((s) => s.exerciseEntries);
  const loadAttemptDetail = useAppStore((s) => s.loadAttemptDetail);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const setPager = useRef<ComponentRef<typeof ScrollView>>(null);
  const [carousels] = useState(() =>
    GRID_SETS.map(() => createRef<ComponentRef<typeof ScrollView>>()),
  );
  const [gridRefs] = useState(
    () =>
      Object.fromEntries(
        GRID_SETS.flatMap((set) =>
          GRID_DESIGNS.map((design) => [
            `${set}/${design}`,
            createRef<ComponentRef<typeof View>>(),
          ]),
        ),
      ) as Record<GridCapture, ShareableRef>,
  );
  const [setIndex, setSetIndex] = useState(0);
  const [verticalPending, setVerticalPending] = useState(false);
  const [horizontalPending, setHorizontalPending] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [page, setPage] = useState(0);
  const design = GRID_DESIGNS[page];
  const gridSet = GRID_SETS[setIndex];
  const captureKey: GridCapture = `${gridSet}/${design}`;
  const pageWidth = width - theme.space.lg * 2;
  const [backgroundPhoto, setBackgroundPhoto] = useState<string>();
  const backgroundPhotoRef = useRef<string>(undefined);
  const [loadedBackgrounds, setLoadedBackgrounds] = useState<Partial<Record<GridCapture, string>>>(
    {},
  );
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
    return {
      kind: 'grid',
      set: gridSet,
      design,
      eyebrow: name,
      completed: i18n.formatNumber(evaluation.creditedDays),
      goal: t('share.gridGoal', { total: i18n.formatNumber(evaluation.durationDays) }),
      headline: recapHeadline,
      cells: evaluation.timeline,
      exerciseIcons: topExercise(exerciseEntries, evaluation, attempt.endedDayKey).map(
        ({ activity }) => exerciseIcons[activity],
      ),
      streak: {
        label: t('progress.bestStreak'),
        value: i18n.formatNumber(evaluation.bestStreak),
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

  const scale = Math.min(1, pageWidth / theme.sizes.shareCardWidth);
  const previewHeight = theme.sizes.shareCardHeight * scale;
  const isGrid = content.kind === 'grid';
  const isOverlay = isGrid && isGridOverlay(content.design);
  const transparent = isOverlay && !backgroundPhoto;
  const onShare = async () => {
    if (isGrid && !isUnlocked(useAppStore.getState().entitlement, 'share')) {
      router.push({ pathname: '/paywall' });
      return;
    }
    setSharing(true);
    try {
      await shareView(isGrid ? gridRefs[captureKey] : ref, t('share.title'), transparent);
    } catch {
      Alert.alert(t('error.title'), t('share.failed'));
    } finally {
      setSharing(false);
    }
  };

  const setPhoto = (uri?: string) => {
    backgroundPhotoRef.current = uri;
    setLoadedBackgrounds({});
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

  const designNames = [
    t('share.designClassic'),
    t('share.designRecap'),
    t('share.designOverlayWhite'),
    t('share.designOverlayBlack'),
  ];
  const moveToPage = (index: number) => {
    const next = Math.min(GRID_DESIGNS.length - 1, Math.max(0, index));
    setPage(next);
    carousels.forEach((carousel) =>
      carousel.current?.scrollTo({ x: next * pageWidth, animated: false }),
    );
  };
  const renderPreview = (card: ShareCardContent) => (
    <View style={{ width: pageWidth, alignItems: 'center', height: previewHeight }}>
      <View style={{ transform: [{ scale }], transformOrigin: 'top' }}>
        {card.kind === 'grid' && isGridOverlay(card.design) && !card.photoUri ? (
          <ShareTransparencyPreview />
        ) : null}
        <ShareCard
          ref={card.kind === 'grid' ? gridRefs[`${card.set}/${card.design}`] : ref}
          content={card}
          brand={APP_CONFIG.displayName}
          accessibilityLabel={t('share.previewLabel')}
          onBackgroundLoad={() => {
            if (
              card.kind === 'grid' &&
              card.photoUri &&
              card.photoUri === backgroundPhotoRef.current
            ) {
              setLoadedBackgrounds((previous) => ({
                ...previous,
                [`${card.set}/${card.design}`]: card.photoUri,
              }));
            }
          }}
          onBackgroundError={() => {
            if (
              card.kind !== 'grid' ||
              !card.photoUri ||
              card.photoUri !== backgroundPhotoRef.current
            )
              return;
            setPhoto();
            Alert.alert(t('error.title'), t('share.failed'));
          }}
        />
      </View>
    </View>
  );

  return (
    <Screen
      footer={
        <Button
          label={t(isGrid && !gridUnlocked ? 'progress.unlockGridShare' : 'share.action')}
          icon="square.and.arrow.up"
          loading={sharing}
          disabled={
            pickingPhoto ||
            verticalPending ||
            horizontalPending ||
            (isOverlay && backgroundPhoto !== loadedBackgrounds[captureKey])
          }
          onPress={() => void onShare()}
          block
        />
      }
    >
      {content.kind === 'grid' ? (
        <View style={{ gap: theme.space.sm }}>
          <View
            accessibilityLabel={t('share.setLabel')}
            style={{ flexDirection: 'row', gap: theme.space.sm }}
          >
            {GRID_SETS.map((set, index) => (
              <Button
                key={set}
                label={t(set === 'original' ? 'share.setOriginal' : 'share.setAbstract')}
                variant={setIndex === index ? 'primary' : 'secondary'}
                selected={setIndex === index}
                disabled={sharing || pickingPhoto || verticalPending || horizontalPending}
                onPress={() => {
                  setSetIndex(index);
                  setPager.current?.scrollTo({ y: index * previewHeight, animated: false });
                }}
              />
            ))}
          </View>
          <ScrollView
            ref={setPager}
            pagingEnabled
            directionalLockEnabled
            contentInsetAdjustmentBehavior="never"
            showsVerticalScrollIndicator={false}
            scrollEnabled={!sharing && !pickingPhoto}
            scrollEventThrottle={16}
            onScroll={({ nativeEvent }) => {
              const position = nativeEvent.contentOffset.y / previewHeight;
              const next = Math.max(0, Math.min(GRID_SETS.length - 1, Math.round(position)));
              setVerticalPending(Math.abs(position - next) > 0.002);
              setSetIndex(next);
            }}
            style={{ width: pageWidth, height: previewHeight, flexGrow: 0 }}
          >
            {GRID_SETS.map((set, index) => (
              <ScrollView
                key={set}
                ref={carousels[index]}
                horizontal
                pagingEnabled
                directionalLockEnabled
                contentInsetAdjustmentBehavior="never"
                showsHorizontalScrollIndicator={false}
                scrollEnabled={index === setIndex && !sharing && !pickingPhoto}
                scrollEventThrottle={16}
                accessibilityElementsHidden={index !== setIndex}
                importantForAccessibility={index === setIndex ? 'auto' : 'no-hide-descendants'}
                onScroll={({ nativeEvent }) => {
                  if (index !== setIndex) return;
                  const position = nativeEvent.contentOffset.x / pageWidth;
                  const next = Math.max(0, Math.min(GRID_DESIGNS.length - 1, Math.round(position)));
                  setHorizontalPending(Math.abs(position - next) > 0.002);
                  if (next !== page) {
                    setPage(next);
                    carousels[1 - index].current?.scrollTo({
                      x: next * pageWidth,
                      animated: false,
                    });
                  }
                }}
                style={{ width: pageWidth, height: previewHeight, flexGrow: 0 }}
              >
                {GRID_DESIGNS.map((option) => (
                  <View
                    key={option}
                    accessibilityElementsHidden={option !== design}
                    importantForAccessibility={option === design ? 'auto' : 'no-hide-descendants'}
                  >
                    {renderPreview({
                      ...content,
                      set,
                      design: option,
                      photoUri: isGridOverlay(option) ? backgroundPhoto : undefined,
                    })}
                  </View>
                ))}
              </ScrollView>
            ))}
          </ScrollView>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t('share.designLabel')}
            accessibilityValue={{
              min: 1,
              max: GRID_DESIGNS.length,
              now: page + 1,
              text: designNames[page],
            }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (sharing || pickingPhoto) return;
              moveToPage(page + (nativeEvent.actionName === 'increment' ? 1 : -1));
            }}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              gap: theme.space.sm,
              minHeight: theme.space.xl,
            }}
          >
            {GRID_DESIGNS.map((option) => (
              <View
                key={option}
                style={{
                  width: option === design ? theme.space.lg : theme.space.sm,
                  height: theme.space.sm,
                  borderRadius: theme.radii.pill,
                  backgroundColor:
                    option === design ? theme.colors.accent : theme.colors.borderStrong,
                }}
              />
            ))}
          </View>
        </View>
      ) : (
        renderPreview(content)
      )}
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
