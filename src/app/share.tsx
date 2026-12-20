import { useFonts } from 'expo-font';
import { router, useLocalSearchParams } from 'expo-router';
import {
  createRef,
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  View,
  useWindowDimensions,
} from 'react-native';

import { Button, EmptyState, Screen, ShareCard, Text, type ShareCardContent } from '@/components';
import {
  ShareTransparencyPreview,
  gridDesignsFor,
  type GridShareDesignId,
  isGridOverlay,
  isPosterSet,
  type GridShareSet,
} from '@/components/GridShareDesign';
import { APP_CONFIG } from '@/config/app';
import { diffDays } from '@/engine/dayKey';
import { isUnlocked } from '@/entitlement/machine';
import { calculateAttemptInsights } from '@/features/attemptInsights';
import { exerciseIcons, exerciseTotals, type ExerciseActivity } from '@/features/exerciseLog';
import { useI18n } from '@/i18n';
import { photoUri, pickPhoto } from '@/services/photos';
import { shareView, type ShareableRef } from '@/services/share';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const GRID_SETS = [
  'original',
  'abstract',
  'sketch',
  'doomed',
  'editorial',
  'impacto',
  'nocturno',
] as const;
const GRID_SET_LABELS = {
  original: 'share.setOriginal',
  abstract: 'share.setAbstract',
  sketch: 'share.setSketch',
  doomed: 'share.setDoomed',
  editorial: 'share.setEditorial',
  impacto: 'share.setImpacto',
  nocturno: 'share.setNocturno',
} as const;
type GridCapture = `${GridShareSet}/${GridShareDesignId}`;

type Params = {
  /** milestone | grid | photo | compare */
  kind?: string;
  day?: string;
  attemptId?: string;
  photoId?: string;
  beforeId?: string;
  afterId?: string;
};

let captureOperation = Promise.resolve();

export default function Share() {
  const params = useLocalSearchParams<Params>();
  return params.kind === 'grid' && Platform.OS === 'ios' ? (
    <ProtectedGridShare />
  ) : (
    <ShareComposer />
  );
}

function ProtectedGridShare() {
  const { t } = useI18n();
  const unlocked = useAppStore((s) => isUnlocked(s.entitlement, 'share'));
  const captureKey = useId();
  const [status, setStatus] = useState<'pending' | 'ready' | 'failed'>('pending');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let release: (() => Promise<void>) | undefined;

    // Keep protection while a paywall covers the modal or a dismissal gesture is in progress.
    captureOperation = captureOperation.then(async () => {
      if (!active) return;
      try {
        const { preventScreenCaptureAsync, allowScreenCaptureAsync } =
          await import('expo-screen-capture');
        if (!active) return;
        release = () => allowScreenCaptureAsync(captureKey);
        await preventScreenCaptureAsync(captureKey);
        if (active) setStatus('ready');
      } catch {
        await release?.().catch(() => undefined);
        release = undefined;
        if (active) setStatus('failed');
      }
    });

    return () => {
      active = false;
      captureOperation = captureOperation.then(() => release?.().catch(() => undefined));
    };
  }, [attempt, captureKey]);

  if (status === 'ready') return <ShareComposer />;
  if (status === 'pending') return <Screen>{null}</Screen>;

  return (
    <Screen>
      <EmptyState icon="square.and.arrow.up" title={t('share.protectionUnavailable')} />
      <Button
        label={t('common.retry')}
        onPress={() => {
          setStatus('pending');
          setAttempt((previous) => previous + 1);
        }}
      />
      {!unlocked ? (
        <Button
          label={t('progress.unlockGridShare')}
          onPress={() => router.push({ pathname: '/paywall' })}
        />
      ) : null}
    </Screen>
  );
}

/**
 * Share-card composer: a visible, scaled preview of the exact view that is
 * rendered to PNG for the iOS share sheet.
 */
function ShareComposer() {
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
  const tabs = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabOffsets = useRef<number[]>([]);
  const carousel = useRef<ComponentRef<typeof ScrollView>>(null);
  const [initialPage, setInitialPage] = useState(0);
  const [gridRefs] = useState(
    () =>
      Object.fromEntries(
        GRID_SETS.flatMap((set) =>
          gridDesignsFor(set).map((design) => [
            `${set}/${design}`,
            createRef<ComponentRef<typeof View>>(),
          ]),
        ),
      ) as Record<GridCapture, ShareableRef>,
  );
  const [setIndex, setSetIndex] = useState(0);
  const [horizontalPending, setHorizontalPending] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [page, setPage] = useState(0);

  const [fontsLoaded, fontError] = useFonts({
    BricolageMedium: require('../../assets/fonts/BricolageGrotesque-500.ttf'),
    BricolageHeavy: require('../../assets/fonts/BricolageGrotesque-800.ttf'),
    PatrickHand: require('../../assets/fonts/PatrickHand-Regular.ttf'),
  });
  const [sections, setSections] = useState({
    water: true,
    reads: true,
    pages: true,
    workouts: false,
  });
  const [hiddenActivities, setHiddenActivities] = useState<ExerciseActivity[]>([]);
  const [measurements, setMeasurements] = useState<{
    key: string;
    heights: Partial<Record<GridCapture, number>>;
  }>();
  const measuredKey = useRef('');
  const gridSet = GRID_SETS[setIndex];
  const poster = isPosterSet(gridSet);
  const designs = gridDesignsFor(gridSet);
  const design = designs[page];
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

  const detail = archived?.attempt.id === requestedId ? archived : null;
  const gridEvaluation = useCurrent ? current : detail?.evaluation;
  const gridAttempt = useCurrent ? currentAttempt : detail?.attempt;
  const insights =
    params.kind === 'grid' && gridAttempt && gridEvaluation
      ? calculateAttemptInsights(
          gridAttempt,
          gridEvaluation,
          useCurrent ? currentLogs : (detail?.logs ?? []),
          materials,
        )
      : undefined;
  const workouts =
    params.kind === 'grid' && gridAttempt && gridEvaluation
      ? exerciseTotals(exerciseEntries, gridEvaluation, gridAttempt.endedDayKey)
      : [];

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
    if (!insights) return null;
    const { averageWaterLiters, totalPages, topGenres } = insights;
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
      todayHasActivity: (evaluation.today?.completedTotal ?? 0) > 0,
      currentDay: evaluation.today
        ? {
            key: evaluation.today.dayKey,
            progress:
              evaluation.today.completedRequired / Math.max(1, evaluation.today.requiredCount),
          }
        : undefined,
      graceDays: new Set(
        evaluation.days.filter((day) => day.outcome === 'grace').map((day) => day.dayKey),
      ),
      workouts: sections.workouts
        ? {
            label: t('insights.topExercises'),
            items: workouts
              .filter(({ activity }) => !hiddenActivities.includes(activity))
              .map(({ activity, minutes }) => ({
                label: t(`exercise.${activity}`),
                value: t('exercise.minutes', { minutes: i18n.formatNumber(minutes) }),
                icon: exerciseIcons[activity],
              })),
          }
        : undefined,
      water:
        sections.water && averageWaterLiters !== null
          ? {
              label: t('insights.waterAverage'),
              value: t('insights.waterValue', { liters: i18n.formatNumber(averageWaterLiters) }),
            }
          : undefined,
      pages:
        sections.pages && totalPages !== null
          ? {
              label: t('insights.totalPages'),
              value: i18n.formatNumber(totalPages),
            }
          : undefined,
      topGenres:
        sections.reads && topGenres.length > 0
          ? {
              label: t('insights.topGenres'),
              items: topGenres.map(({ genre }) => genre),
            }
          : undefined,
    };
  };

  const content = buildContent();
  const gridContent = content?.kind === 'grid' ? content : undefined;
  const layoutKey = JSON.stringify([
    gridContent?.eyebrow,
    gridContent?.headline,
    gridContent?.completed,
    gridContent?.goal,
    gridContent?.cells.length,
    gridContent?.water,
    gridContent?.pages,
    gridContent?.topGenres,
    gridContent?.workouts,
    fontsLoaded,
    theme.presetId,
  ]);
  useLayoutEffect(() => {
    measuredKey.current = layoutKey;
  }, [layoutKey]);

  const heights = measurements?.key === layoutKey ? measurements.heights : undefined;
  const cardHeight = Math.max(theme.sizes.shareCardHeight, ...Object.values(heights ?? {}));
  const scale = Math.min(1, pageWidth / theme.sizes.shareCardWidth);
  const previewHeight = cardHeight * scale;

  if (!content) {
    return (
      <Screen>
        <EmptyState icon="square.and.arrow.up" title={t('share.nothing')} />
      </Screen>
    );
  }

  const isGrid = content.kind === 'grid';
  const isOverlay = isGrid && isGridOverlay(content.design);
  const transparent = isOverlay && !backgroundPhoto;
  const layoutPending = isGrid && !heights?.[captureKey];
  const fontPending = isGrid && !poster && gridSet !== 'original' && !fontsLoaded;
  const onShare = async () => {
    if (layoutPending || fontPending || horizontalPending) return;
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

  const designNames: Record<GridShareDesignId, string> = {
    classic: t('share.designClassic'),
    recap: t('share.designRecap'),
    blueberry: t('share.designBlueberry'),
    guava: t('share.designGuava'),
    mint: t('share.designMint'),
    overlayWhite: t('share.designOverlayWhite'),
    overlayBlack: t('share.designOverlayBlack'),
  };
  const moveToPage = (index: number) => {
    const next = Math.min(designs.length - 1, Math.max(0, index));
    setPage(next);
    carousel.current?.scrollTo({ x: next * pageWidth, animated: false });
  };
  const renderPreview = (card: ShareCardContent) => (
    <View style={{ width: pageWidth, alignItems: 'center', height: previewHeight }}>
      <View style={{ transform: [{ scale }], transformOrigin: 'top' }}>
        {card.kind === 'grid' && isGridOverlay(card.design) && !card.photoUri ? (
          <ShareTransparencyPreview height={cardHeight} />
        ) : null}
        <ShareCard
          ref={card.kind === 'grid' ? gridRefs[`${card.set}/${card.design}`] : ref}
          gridLayoutKey={card.kind === 'grid' ? layoutKey : undefined}
          content={card}
          gridHeight={card.kind === 'grid' ? cardHeight : undefined}
          onGridMeasure={
            card.kind === 'grid'
              ? (height) => {
                  if (measuredKey.current !== layoutKey) return;
                  const key: GridCapture = `${card.set}/${card.design}`;
                  setMeasurements((previous) => {
                    const heights = previous?.key === layoutKey ? previous.heights : {};
                    if (heights[key] === height) return previous;
                    return { key: layoutKey, heights: { ...heights, [key]: height } };
                  });
                }
              : undefined
          }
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
            layoutPending ||
            fontPending ||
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
          <ScrollView
            ref={tabs}
            horizontal
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            accessibilityLabel={t('share.setLabel')}
          >
            {GRID_SETS.map((set, index) => (
              <Pressable
                key={set}
                accessibilityRole="tab"
                accessibilityState={{ selected: setIndex === index }}
                disabled={sharing || pickingPhoto || horizontalPending}
                onLayout={({ nativeEvent }) => {
                  tabOffsets.current[index] = nativeEvent.layout.x;
                }}
                onPress={() => {
                  const nextPage = Math.max(0, gridDesignsFor(set).indexOf(design));
                  setInitialPage(nextPage);
                  setPage(nextPage);
                  setSetIndex(index);
                  tabs.current?.scrollTo({ x: tabOffsets.current[index] ?? 0, animated: true });
                }}
                style={{
                  minHeight: 44,
                  justifyContent: 'center',
                  paddingHorizontal: theme.space.sm,
                }}
              >
                <Text style={{ textDecorationLine: setIndex === index ? 'underline' : 'none' }}>
                  {t(GRID_SET_LABELS[set])}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {poster ? (
            renderPreview(content)
          ) : (
            <ScrollView
              key={gridSet}
              ref={carousel}
              contentOffset={{ x: initialPage * pageWidth, y: 0 }}
              horizontal
              pagingEnabled
              directionalLockEnabled
              contentInsetAdjustmentBehavior="never"
              showsHorizontalScrollIndicator={false}
              scrollEnabled={!sharing && !pickingPhoto}
              scrollEventThrottle={16}
              onScroll={({ nativeEvent }) => {
                const position = nativeEvent.contentOffset.x / pageWidth;
                const next = Math.max(0, Math.min(designs.length - 1, Math.round(position)));
                setHorizontalPending(Math.abs(position - next) > 0.002);
                if (next !== page) {
                  setPage(next);
                }
              }}
              style={{ width: pageWidth, height: previewHeight, flexGrow: 0 }}
            >
              {designs.map((option) => (
                <View
                  key={option}
                  accessibilityElementsHidden={option !== design}
                  importantForAccessibility={option === design ? 'auto' : 'no-hide-descendants'}
                >
                  {renderPreview({
                    ...content,
                    set: gridSet,
                    design: option,
                    photoUri: isGridOverlay(option) ? backgroundPhoto : undefined,
                  })}
                </View>
              ))}
            </ScrollView>
          )}
          {!poster && (
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={t('share.designLabel')}
              accessibilityValue={{
                min: 1,
                max: designs.length,
                now: page + 1,
                text: designNames[design],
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
              {designs.map((option) => (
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
          )}
        </View>
      ) : (
        renderPreview(content)
      )}
      {fontError && !poster && gridSet !== 'original' && isGrid ? (
        <Text variant="caption">{t('share.fontFailed')}</Text>
      ) : null}
      {isGrid && insights ? (
        <View style={{ gap: theme.space.sm }}>
          <Text variant="heading">{t('share.customize')}</Text>
          {(
            [
              ['workouts', 'insights.topExercises', workouts.length > 0],
              ['reads', 'insights.topGenres', insights.topGenres.length > 0],
              ['pages', 'insights.totalPages', insights.totalPages !== null],
              ['water', 'insights.waterAverage', insights.averageWaterLiters !== null],
            ] as const
          )
            .filter(([, , available]) => available)
            .map(([section, label]) => (
              <Fragment key={section}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: theme.space.sm,
                  }}
                >
                  <Text style={{ flexShrink: 1 }}>{t(label)}</Text>
                  <Switch
                    accessibilityLabel={t(label)}
                    value={sections[section]}
                    disabled={sharing}
                    onValueChange={(value) =>
                      setSections((previous) => ({ ...previous, [section]: value }))
                    }
                  />
                </View>
                {section === 'workouts' && sections.workouts
                  ? workouts.map(({ activity, minutes }) => (
                      <View
                        key={activity}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: theme.space.sm,
                          paddingStart: theme.space.md,
                        }}
                      >
                        <View style={{ flexShrink: 1 }}>
                          <Text>{t(`exercise.${activity}`)}</Text>
                          <Text variant="caption">
                            {t('exercise.minutes', { minutes: i18n.formatNumber(minutes) })}
                          </Text>
                        </View>
                        <Switch
                          accessibilityLabel={t(`exercise.${activity}`)}
                          value={!hiddenActivities.includes(activity)}
                          disabled={sharing}
                          onValueChange={(visible) =>
                            setHiddenActivities((previous) =>
                              visible
                                ? previous.filter((item) => item !== activity)
                                : [...previous, activity],
                            )
                          }
                        />
                      </View>
                    ))
                  : null}
              </Fragment>
            ))}
        </View>
      ) : null}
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
