import { create } from 'zustand';

import { findDifficulty } from '@/challenges/schema';
import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import { APP_CONFIG } from '@/config/app';
import type {
  AttemptRecord,
  ChallengeRecord,
  ChallengeSource,
  DayNoteRecord,
  ExerciseInput,
  ExerciseRecord,
  MaterialRecord,
  PhotoRecord,
  ReminderRecord,
  ReminderUpsert,
  Repositories,
  TaskLogRecord,
} from '@/data/repositories';
import { newId } from '@/data/ids';
import { createSqliteRepositories } from '@/data/sqlite/repositories';
import { deleteAppDatabase, openAppDatabase } from '@/data/sqlite/open';
import {
  addDays,
  compareDayKeys,
  dayEndInstant,
  formatDayEnd,
  isDayKey,
  logicalDayKey,
  type DayKey,
} from '@/engine/dayKey';
import { evaluateAttempt, evaluateAttemptOnDay, taskTarget } from '@/engine/evaluate';
import type {
  AttemptEvaluation,
  ChallengeDefinition,
  DifficultyRules,
  TaskDefinition,
  TaskLog,
} from '@/engine/types';
import {
  evaluateEntitlement,
  type EntitlementSnapshot,
  type EntitlementState,
} from '@/entitlement/machine';
import type { ProductInfo, PurchaseOutcome } from '@/entitlement/providers/types';
import { entitlementService } from '@/entitlement/service';
import { createTranslator, deviceLocale, type Locale } from '@/i18n';
import { nowMs, setDevTimeOffset } from '@/services/clock';
import { hapticCelebrate, hapticSuccess, hapticTap, setHapticsEnabled } from '@/services/haptics';
import { appleHealthProvider } from '@/services/health/appleHealth';
import { groupByDay, healthTaskLinks, matchWorkouts } from '@/services/health/match';
import { applyReminderPlan, cancelAllReminders } from '@/services/notifications';
import { deleteAllPhotoFiles, deletePhotoFile, storePhoto } from '@/services/photos';
import { planReminders, type ReminderPlanInput } from '@/services/reminderPlan';
import {
  getReminderCategories,
  reminderCategoryTaskIds,
  type ReminderPreferences,
} from '@/services/reminderPreferences';
import {
  registerStartupIntegration,
  STARTUP_DIAGNOSTICS_ENABLED,
} from '@/services/startupDiagnostics';
import { clearWidgetSummary, publishWidgetSummary } from '@/services/widget';
import { buildWidgetSummary } from '@/services/widgetSummary';
import { isChecklistReviewCurrent, type ChecklistReview } from '@/features/dailyCheckIn';
import { exerciseActivities, exerciseLimitError, isWorkoutTask } from '@/features/exerciseLog';
import {
  counterValueAfterMaterial,
  normalizeGenre,
  normalizeMaterialUrl,
  READING_LIMITS,
} from '@/features/readingLog';
import { buildTheme } from '@/theme/presets';

import { DEFAULT_SETTINGS, parseSettings, type Settings } from './settings';

/**
 * In-memory app state, hydrated from SQLite. Repositories are the source of
 * truth; the store holds a copy plus the derived engine evaluation. Every
 * write goes repository → reload → recompute → side effects (widget,
 * reminders).
 */

export type ActionResult =
  { ok: true } | { ok: false; reason: 'invalid' | 'error'; message?: string };

const OK: ActionResult = { ok: true };
/** Synthetic reminder target for the daily check-in (task reminder with no task id). */
export const CHECKIN_REMINDER_ID = '__checkin';

interface AppState {
  status: 'booting' | 'ready' | 'error';
  bootError: string | null;
  settings: Settings;
  challenges: ChallengeRecord[];
  attempts: AttemptRecord[];
  /** The attempt in progress (DB status active), if any. */
  attempt: AttemptRecord | null;
  logs: TaskLogRecord[];
  notes: DayNoteRecord[];
  photos: PhotoRecord[];
  materials: MaterialRecord[];
  exerciseEntries: ExerciseRecord[];
  reminders: ReminderRecord[];
  reminderCoverageThrough: Date | null;
  evaluation: AttemptEvaluation | null;
  now: number;
  entitlementSnapshot: EntitlementSnapshot;
  entitlement: EntitlementState;
  product: ProductInfo | null;
  productStatus: 'idle' | 'loading' | 'ready' | 'unavailable';
  healthSyncing: boolean;

  boot(): Promise<void>;
  tick(): void;
  onForeground(): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  completeOnboarding(input: {
    challengeId: string;
    difficultyId: string;
    startDayKey: DayKey;
    endOfDayReminder: boolean;
    morningReminderTime: string | null;
    reminderPreferences?: ReminderPreferences;
  }): Promise<ActionResult>;
  startAttempt(input: {
    challengeId: string;
    difficultyId: string;
    startDayKey: DayKey;
  }): Promise<ActionResult>;
  restartAfterFailure(startDayKey: DayKey): Promise<ActionResult>;
  abandonAttempt(): Promise<void>;
  /** Moves a scheduled attempt's start to today. */
  startNow(): Promise<ActionResult>;
  /** Loads an archived attempt and evaluates it as of its last day (read-only views). */
  loadAttemptDetail(id: string): Promise<{
    attempt: AttemptRecord;
    evaluation: AttemptEvaluation;
    logs: TaskLogRecord[];
  } | null>;
  toggleTask(taskId: string, dayKey: DayKey): Promise<ActionResult>;
  hasCheckIn(requestId: string): Promise<boolean>;
  applyCheckIn(requestId: string, review: ChecklistReview): Promise<ActionResult>;
  setTaskValue(
    taskId: string,
    dayKey: DayKey,
    value: number,
    text?: string | null,
  ): Promise<ActionResult>;
  stepCounter(taskId: string, dayKey: DayKey, direction: 1 | -1): Promise<ActionResult>;
  toggleTimer(taskId: string, dayKey: DayKey): Promise<ActionResult>;
  saveDayNote(dayKey: DayKey, text: string): Promise<ActionResult>;
  addPhoto(
    dayKey: DayKey,
    taskId: string | null,
    picked: { uri: string; width: number; height: number },
  ): Promise<ActionResult>;
  removePhoto(photoId: string): Promise<ActionResult>;
  saveMaterial(input: {
    id?: string;
    dayKey: DayKey;
    taskId: string;
    name: string;
    url: string;
    pages: number | null;
    genre: string;
    summary: string;
  }): Promise<ActionResult & { id?: string }>;
  deleteMaterial(materialId: string): Promise<ActionResult>;
  saveChallenge(
    definition: ChallengeDefinition,
    source: Exclude<ChallengeSource, 'builtin'>,
  ): Promise<ActionResult & { id?: string }>;
  deleteChallenge(id: string): Promise<void>;
  saveReminder(input: ReminderUpsert): Promise<void>;
  saveExercise(input: ExerciseInput & { id?: string }): Promise<void>;
  removeExercise(id: string): Promise<void>;
  syncHealth(fullHistory?: boolean): Promise<void>;
  loadProduct(): Promise<void>;
  purchase(): Promise<PurchaseOutcome>;
  restorePurchases(): Promise<boolean>;
  devSetTimeOffset(ms: number): Promise<void>;
  devResetAll(): Promise<void>;
  devSeedDemo(): Promise<void>;
}

let repos: Repositories | null = null;
let sideEffectTimer: ReturnType<typeof setTimeout> | null = null;

function requireRepos(): Repositories {
  if (!repos) throw new Error('Database not ready');
  return repos;
}

export function resolveLocale(settings: Settings): Locale {
  return settings.locale ?? deviceLocale();
}

function toEngineLogs(logs: readonly TaskLogRecord[]): TaskLog[] {
  return logs.map((l) => ({ taskId: l.taskId, dayKey: l.dayKey, value: l.value, text: l.text }));
}

function computeEvaluation(
  attempt: AttemptRecord | null,
  logs: readonly TaskLogRecord[],
  settings: Settings,
  now: number,
): AttemptEvaluation | null {
  if (!attempt) return null;
  return evaluateAttempt({
    definition: attempt.definition,
    rules: attempt.difficulty,
    startDayKey: attempt.startDayKey,
    logs: toEngineLogs(logs),
    now: new Date(now),
    dayEndMinutes: settings.dayEndMinutes,
    lastSeenDayKey: settings.lastSeenDayKey,
  });
}

export function todayKeyFor(settings: Settings, now: number): DayKey {
  return logicalDayKey(new Date(now), settings.dayEndMinutes);
}

function findLog(
  logs: readonly TaskLogRecord[],
  taskId: string,
  dayKey: DayKey,
): TaskLogRecord | undefined {
  return logs.find((l) => l.taskId === taskId && l.dayKey === dayKey);
}

export const useAppStore = create<AppState>((set, get) => {
  /** Reloads everything attempt-scoped from SQLite and recomputes. */
  const reload = async () => {
    const r = requireRepos();
    const [challenges, attempts, attempt, photos, materials, reminders, exerciseEntries] =
      await Promise.all([
        r.challenges.list(),
        r.attempts.list(),
        r.attempts.getActive(),
        r.photos.listAll(),
        r.materials.listAll(),
        r.reminders.list(),
        r.exercise.list(),
      ]);
    const [logs, notes] = attempt
      ? await Promise.all([r.logs.listForAttempt(attempt.id), r.notes.listForAttempt(attempt.id)])
      : [[], []];
    set({
      challenges,
      attempts,
      attempt,
      photos,
      materials,
      reminders,
      logs,
      notes,
      exerciseEntries,
    });
    recompute();
  };

  const reloadLogs = async () => {
    const { attempt } = get();
    if (!attempt) return;
    const r = requireRepos();
    const [logs, notes, photos, materials] = await Promise.all([
      r.logs.listForAttempt(attempt.id),
      r.notes.listForAttempt(attempt.id),
      r.photos.listAll(),
      r.materials.listAll(),
    ]);
    set({ logs, notes, photos, materials });
    recompute();
  };

  /** Pure-ish derivation from current state + clock; schedules side effects. */
  const recompute = () => {
    const { attempt, logs, settings, entitlementSnapshot } = get();
    const now = nowMs();
    const evaluation = computeEvaluation(attempt, logs, settings, now);
    const entitlement = evaluateEntitlement(entitlementSnapshot);
    set({ evaluation, entitlement, now });
    scheduleSideEffects();
  };

  const scheduleSideEffects = () => {
    if (sideEffectTimer) clearTimeout(sideEffectTimer);
    sideEffectTimer = setTimeout(() => {
      sideEffectTimer = null;
      void runSideEffects();
    }, 400);
  };

  const publishCurrentWidget = () => {
    const { attempt, evaluation, settings } = get();
    const now = nowMs();
    const todayKey = todayKeyFor(settings, now);
    const i18n = createTranslator(resolveLocale(settings));
    const tasks = attempt?.definition.tasks ?? [];
    const today = evaluation?.today;
    const dayEndsAt = dayEndInstant(todayKey, settings.dayEndMinutes).getTime();
    publishWidgetSummary(
      buildWidgetSummary({
        now,
        dayEndsAt,
        evaluation,
        challengeName: attempt ? i18n.localize(attempt.definition.name) : '',
        tasks: tasks.map((t) => ({
          title: i18n.localize(t.title),
          done: Boolean(today?.taskDone[t.id]),
          optional: Boolean(t.optional),
        })),
        labels: {
          taskCount: today
            ? i18n.t('today.taskCount', {
                done: today.completedRequired,
                total: today.requiredCount,
              })
            : undefined,
          resetTaskCount: today
            ? i18n.t('today.taskCount', { done: 0, total: today.requiredCount })
            : undefined,
          tasksRemaining: today
            ? i18n.t('widget.tasksRemaining', {
                count: today.requiredCount - today.completedRequired,
              })
            : undefined,
          resetTasksRemaining: today
            ? i18n.t('widget.tasksRemaining', { count: today.requiredCount })
            : undefined,
          day: i18n.t('widget.day'),
          of: i18n.t('widget.of'),
          streak: i18n.t('widget.streak'),
          dayComplete: i18n.t('widget.dayComplete'),
          newDay: i18n.t('widget.newDay'),
          noChallenge: i18n.t('widget.noChallenge'),
          startsIn: i18n.t('widget.startsIn'),
          finished: i18n.t('widget.finished'),
          restart: i18n.t('widget.restart'),
          readingAdd: i18n.t('reading.widgetAdd'),
          exerciseAdd: i18n.t('exercise.widgetAdd'),
        },
        light: buildTheme(settings.themePreset, false).colors,
        dark: buildTheme(settings.themePreset, true).colors,
      }),
      { throwOnError: STARTUP_DIAGNOSTICS_ENABLED },
    );
  };

  const initializeStoreKit = async () => {
    const purchased = get().entitlementSnapshot.purchased;
    const onOwned = () => {
      void entitlementService.markPurchased().then((entitlementSnapshot) => {
        set({ entitlementSnapshot });
        recompute();
      });
    };
    await entitlementService.provider.init(onOwned);
    // Pick up an existing purchase without a prompt on a new device.
    if (!purchased && (await entitlementService.provider.isOwned())) onOwned();
  };

  if (STARTUP_DIAGNOSTICS_ENABLED) {
    registerStartupIntegration('storekit', initializeStoreKit);
    registerStartupIntegration('healthkit', () => get().syncHealth());
    registerStartupIntegration('widget', publishCurrentWidget);
  }

  /** Widget snapshot + reminder schedule + day bookkeeping. Best effort. */
  const runSideEffects = async () => {
    const snapshot = get();
    const { attempt, evaluation, settings } = snapshot;
    if (snapshot.status !== 'ready') return;
    const now = nowMs();
    const todayKey = todayKeyFor(settings, now);

    // Remember the furthest day seen (clock-moved-back detection).
    if (!settings.lastSeenDayKey || compareDayKeys(todayKey, settings.lastSeenDayKey) > 0) {
      await get().updateSettings({ lastSeenDayKey: todayKey });
      return;
    }

    // An attempt that reached its final closed day is archived as completed.
    if (attempt && evaluation?.status === 'completed' && evaluation.completedOn) {
      await requireRepos().attempts.end(
        attempt.id,
        'completed',
        evaluation.completedOn,
        'completed',
      );
      await reload();
      return;
    }

    if (STARTUP_DIAGNOSTICS_ENABLED) return;
    try {
      publishCurrentWidget();
    } catch (e) {
      console.warn('Widget summary failed', e);
    }

    try {
      await reconcileReminders(snapshot, now, todayKey);
    } catch (e) {
      console.warn('Reminder scheduling failed', e);
    }
  };

  const reconcileReminders = async (
    { attempt, evaluation, settings, reminders }: AppState,
    now: number,
    todayKey: DayKey,
  ) => {
    const i18n = createTranslator(resolveLocale(settings));
    const tasks = attempt?.definition.tasks ?? [];
    const today = evaluation?.today;

    const active =
      attempt &&
      evaluation &&
      (evaluation.status === 'active' || evaluation.status === 'scheduled');
    const { level, general, activity } = settings.reminderPreferences;
    if (!active || level === 'off') {
      await cancelAllReminders();
      set({ reminderCoverageThrough: null });
      return;
    }
    const eod = reminders.find((r) => r.kind === 'end_of_day');
    // Final logical day still to be lived (today counts unless it already passed).
    const lastDayKey =
      evaluation.status === 'scheduled'
        ? addDays(evaluation.startDayKey, evaluation.durationDays - 1)
        : addDays(
            evaluation.todayKey,
            Math.max(0, evaluation.remainingDays - (today?.passed ? 0 : 1)),
          );
    const categories = getReminderCategories(attempt.definition);
    const groupedReminders: NonNullable<ReminderPlanInput['groupedReminders']>[number][] = [];
    if (level === 'general') {
      groupedReminders.push({
        times: general,
        title: i18n.t('reminder.generalTitle'),
        body: i18n.t('reminder.generalBody'),
      });
    }
    if (level === 'activity') {
      for (const category of categories) {
        const taskIds = reminderCategoryTaskIds(attempt.definition, category);
        const readingTarget = tasks.find((task) => task.id === 'reading')?.target;
        const remainingExercise = taskIds.filter((id) => !today?.taskDone[id]);
        const copy = {
          water: i18n.t('reminder.waterBody'),
          exercise: i18n.t('reminder.exerciseBody'),
          diet: i18n.t('reminder.foodBody'),
          reading: readingTarget
            ? i18n.t('reminder.readingBody', { pages: readingTarget })
            : i18n.t('reminder.readingGenericBody'),
          photo: i18n.t('reminder.photoBody'),
        };
        const title = {
          water: i18n.t('reminders.water'),
          exercise: i18n.t('reminders.exercise'),
          diet: i18n.t('reminders.food'),
          reading: i18n.t('reminders.reading'),
          photo: i18n.t('reminders.photo'),
        };
        groupedReminders.push({
          times: activity[category],
          title: title[category],
          body: copy[category],
          taskIds,
          todayBody:
            category === 'exercise' &&
            remainingExercise.length === 1 &&
            remainingExercise[0] === 'workout-outdoor'
              ? i18n.t('reminder.outdoorBody')
              : undefined,
        });
      }
      if (categories.length === 0) {
        for (const reminder of reminders) {
          if (!reminder.enabled || reminder.kind !== 'task' || !reminder.taskId || !reminder.time)
            continue;
          const task = tasks.find((candidate) => candidate.id === reminder.taskId);
          if (!task) continue;
          const title = i18n.localize(task.title);
          groupedReminders.push({
            times: [reminder.time],
            title,
            body: i18n.t('reminder.taskBody', { task: title }),
            taskIds: [task.id],
          });
        }
      }
    }
    const plan = planReminders({
      now: new Date(now),
      dayEndMinutes: settings.dayEndMinutes,
      todayKey,
      firstDayKey: attempt.startDayKey,
      lastDayKey,
      tasks: [
        ...tasks.map((t) => ({ id: t.id, title: i18n.localize(t.title) })),
        {
          id: CHECKIN_REMINDER_ID,
          title: i18n.t('reminder.checkinTitle'),
          body: i18n.t('reminder.checkinBody'),
        },
      ],
      todayDone: today?.taskDone ?? {},
      todayRemaining: today ? today.requiredCount - today.completedRequired : tasks.length,
      groupedReminders,
      combinedTitle: i18n.t('reminder.combinedTitle'),
      taskReminders: reminders
        .filter((r) => level === 'basic' && r.kind === 'task' && r.time)
        .map((r) => ({
          taskId: r.taskId ?? CHECKIN_REMINDER_ID,
          time: r.time!,
          enabled: r.enabled,
        })),
      endOfDay: {
        enabled: level === 'basic' && (eod?.enabled ?? false),
        leadMinutes: eod?.leadMinutes ?? APP_CONFIG.notifications.defaultEndOfDayLeadMinutes,
      },
      horizonDays: APP_CONFIG.notifications.horizonDays,
      maxPending: APP_CONFIG.notifications.maxPending,
      formatDayEnd: i18n.formatMinutes(settings.dayEndMinutes),
      text: {
        taskTitle: (title) => title,
        taskBody: (title) => i18n.t('reminder.taskBody', { task: title }),
        endOfDayTitle: i18n.t('reminder.eodTitle'),
        endOfDayBodyToday: (remaining, at) =>
          i18n.tp('reminder.eodBodyToday', remaining, { time: at }),
        endOfDayBodyFuture: (at) => i18n.t('reminder.eodBodyFuture', { time: at }),
      },
    });
    const applied = await applyReminderPlan(plan);
    set({ reminderCoverageThrough: applied ? (plan.at(-1)?.date ?? null) : null });
  };

  if (STARTUP_DIAGNOSTICS_ENABLED) {
    registerStartupIntegration('reminders', async () => {
      const snapshot = get();
      if (snapshot.status !== 'ready') throw new Error('App data is not ready');
      const now = nowMs();
      await reconcileReminders(snapshot, now, todayKeyFor(snapshot.settings, now));
    });
  }

  /** Shared guard for anything that records new check-in data. */
  const canWriteDay = (dayKey: DayKey): boolean => {
    const { attempt, evaluation } = get();
    if (!attempt || !evaluation) return false;
    if (compareDayKeys(dayKey, attempt.startDayKey) < 0) return false;
    return compareDayKeys(dayKey, evaluation.todayKey) <= 0;
  };

  const writeLog = async (
    task: TaskDefinition,
    dayKey: DayKey,
    value: number,
    text: string | null,
    timerStartedAt: number | null = null,
  ): Promise<ActionResult> => {
    const { attempt, evaluation } = get();
    if (!attempt) return { ok: false, reason: 'invalid' };
    if (!canWriteDay(dayKey)) return { ok: false, reason: 'invalid' };
    const wasPassed = evaluation?.days.find((d) => d.dayKey === dayKey)?.passed ?? false;
    await requireRepos().logs.upsert({
      attemptId: attempt.id,
      dayKey,
      taskId: task.id,
      value,
      text,
      source: 'manual',
      timerStartedAt,
    });
    await reloadLogs();
    const nowPassed = get().evaluation?.days.find((d) => d.dayKey === dayKey)?.passed ?? false;
    if (!wasPassed && nowPassed) hapticCelebrate();
    return OK;
  };

  /** Archives whatever attempt is running and starts a new one. */
  const createAttempt = async (
    challengeId: string,
    definition: ChallengeDefinition,
    difficulty: DifficultyRules,
    startDayKey: DayKey,
  ): Promise<ActionResult> => {
    const r = requireRepos();
    const todayKey = todayKeyFor(get().settings, nowMs());
    if (compareDayKeys(startDayKey, todayKey) < 0) return { ok: false, reason: 'invalid' };
    const { attempt, evaluation } = get();
    if (attempt) {
      // A failed-but-unarchived attempt ends where it failed; anything else is abandoned.
      if (evaluation?.status === 'failed' && evaluation.failedOn) {
        await r.attempts.end(attempt.id, 'failed', evaluation.failedOn.dayKey, 'missed-day');
      } else {
        await r.attempts.end(attempt.id, 'abandoned', todayKey, 'switched');
      }
    }
    await r.attempts.create({ challengeId, definition, difficulty, startDayKey });
    await reload();
    return OK;
  };

  const taskById = (taskId: string): TaskDefinition | undefined =>
    get().attempt?.definition.tasks.find((t) => t.id === taskId);

  return {
    status: 'booting',
    bootError: null,
    settings: DEFAULT_SETTINGS,
    challenges: [],
    attempts: [],
    attempt: null,
    logs: [],
    notes: [],
    photos: [],
    materials: [],
    exerciseEntries: [],
    reminders: [],
    reminderCoverageThrough: null,
    evaluation: null,
    now: Date.now(),
    entitlementSnapshot: { purchased: false },
    entitlement: { kind: 'free' },
    product: null,
    productStatus: 'idle',
    healthSyncing: false,

    async boot() {
      set({ status: 'booting', bootError: null });
      try {
        const db = await openAppDatabase();
        repos = createSqliteRepositories(db);
        for (const template of BUILTIN_TEMPLATES) await repos.challenges.save(template, 'builtin');
        const settings = parseSettings(await repos.settings.getAll());
        setDevTimeOffset(settings.devTimeOffsetMs);
        setHapticsEnabled(settings.hapticsEnabled);
        const entitlementSnapshot = await entitlementService.load();
        set({ settings, entitlementSnapshot });
        await reload();
        set({ status: 'ready' });
        recompute();
        if (!STARTUP_DIAGNOSTICS_ENABLED) {
          void initializeStoreKit().catch(() => {});
          void get().syncHealth();
        }
      } catch (e) {
        set({ status: 'error', bootError: e instanceof Error ? e.message : String(e) });
      }
    },

    tick() {
      if (get().status === 'ready') recompute();
    },

    async onForeground() {
      if (get().status !== 'ready') return;
      recompute();
      if (!STARTUP_DIAGNOSTICS_ENABLED) await get().syncHealth();
    },

    async updateSettings(input) {
      const r = requireRepos();
      const patch = { ...input };
      // A new day end can move "today" back a day; that is not a clock change.
      if (
        patch.dayEndMinutes !== undefined &&
        patch.dayEndMinutes !== get().settings.dayEndMinutes
      ) {
        patch.lastSeenDayKey = todayKeyFor({ ...get().settings, ...patch }, nowMs());
      }
      const next = { ...get().settings, ...patch };
      for (const [key, value] of Object.entries(patch)) await r.settings.set(key, value);
      if (patch.hapticsEnabled !== undefined) setHapticsEnabled(patch.hapticsEnabled);
      if (patch.devTimeOffsetMs !== undefined) setDevTimeOffset(patch.devTimeOffsetMs);
      set({ settings: next });
      recompute();
    },

    async completeOnboarding(input) {
      const result = await get().startAttempt(input);
      if (!result.ok) return result;
      const r = requireRepos();
      await r.reminders.upsert({
        kind: 'end_of_day',
        taskId: null,
        time: null,
        leadMinutes: APP_CONFIG.notifications.defaultEndOfDayLeadMinutes,
        enabled: input.endOfDayReminder,
      });
      // A task reminder without a task id is the daily check-in nudge.
      await r.reminders.upsert({
        kind: 'task',
        taskId: null,
        time: input.morningReminderTime ?? '07:00',
        leadMinutes: null,
        enabled: input.morningReminderTime !== null,
      });
      await get().updateSettings({
        onboardingComplete: true,
        ...(input.reminderPreferences ? { reminderPreferences: input.reminderPreferences } : {}),
      });
      await reload();
      return OK;
    },

    async startAttempt({ challengeId, difficultyId, startDayKey }) {
      const challenge = await requireRepos().challenges.get(challengeId);
      if (!challenge) return { ok: false, reason: 'invalid' };
      return createAttempt(
        challengeId,
        challenge.definition,
        findDifficulty(challenge.definition, difficultyId),
        startDayKey,
      );
    },

    async restartAfterFailure(startDayKey) {
      const { attempt } = get();
      if (!attempt) return { ok: false, reason: 'invalid' };
      // Restart from the attempt's own snapshot: works even if the challenge was since edited or deleted.
      return createAttempt(
        attempt.challengeId,
        attempt.definition,
        attempt.difficulty,
        startDayKey,
      );
    },

    async abandonAttempt() {
      const { attempt, evaluation, settings } = get();
      if (!attempt) return;
      const r = requireRepos();
      if (evaluation?.status === 'failed' && evaluation.failedOn) {
        await r.attempts.end(attempt.id, 'failed', evaluation.failedOn.dayKey, 'missed-day');
      } else {
        await r.attempts.end(attempt.id, 'abandoned', todayKeyFor(settings, nowMs()), 'user-ended');
      }
      await reload();
    },

    async startNow() {
      const { attempt, evaluation, settings } = get();
      if (!attempt || evaluation?.status !== 'scheduled') return { ok: false, reason: 'invalid' };
      await requireRepos().attempts.updateStart(attempt.id, todayKeyFor(settings, nowMs()));
      await reload();
      return OK;
    },

    async loadAttemptDetail(id) {
      const r = requireRepos();
      const attempt = await r.attempts.get(id);
      if (!attempt) return null;
      const logs = await r.logs.listForAttempt(id);
      if (attempt.status === 'active' && get().attempt?.id === id && get().evaluation) {
        return { attempt, logs, evaluation: get().evaluation! };
      }
      // Archived: judge every day up to and including the last one it lived.
      const lastDay = attempt.endedDayKey ?? todayKeyFor(get().settings, nowMs());
      const evaluation = evaluateAttemptOnDay({
        definition: attempt.definition,
        rules: attempt.difficulty,
        startDayKey: attempt.startDayKey,
        logs: toEngineLogs(logs),
        todayKey: attempt.status === 'abandoned' ? lastDay : addDays(lastDay, 1),
      });
      return { attempt, logs, evaluation };
    },

    async toggleTask(taskId, dayKey) {
      const task = taskById(taskId);
      if (!task) return { ok: false, reason: 'invalid' };
      const done =
        get().evaluation?.days.find((d) => d.dayKey === dayKey)?.taskDone[taskId] ?? false;
      const existing = findLog(get().logs, taskId, dayKey);
      let value: number;
      switch (task.type) {
        case 'checkbox':
        case 'photo':
          value = done ? 0 : 1;
          break;
        case 'counter':
          value = done ? 0 : taskTarget(task);
          break;
        case 'timer':
          value = done ? 0 : taskTarget(task) * 60;
          break;
        case 'note':
          return { ok: false, reason: 'invalid' };
      }
      const result = await writeLog(task, dayKey, value, existing?.text ?? null);
      if (result.ok) (done ? hapticTap : hapticSuccess)();
      return result;
    },

    async hasCheckIn(requestId) {
      return requireRepos().logs.hasCheckIn(requestId);
    },

    async applyCheckIn(requestId, review) {
      try {
        const repository = requireRepos().logs;
        if (await repository.hasCheckIn(requestId)) {
          await reloadLogs();
          return OK;
        }

        const { attempt, settings, logs, evaluation } = get();
        if (!attempt || evaluation?.status !== 'active' || !canWriteDay(review.dayKey)) {
          return { ok: false, reason: 'invalid' };
        }

        const context = {
          attemptId: attempt.id,
          dayEndMinutes: settings.dayEndMinutes,
          now: new Date(nowMs()),
          tasks: attempt.definition.tasks,
          logs,
        };
        const items = review.items.filter((item) => item.status === 'ready');
        if (items.length !== review.items.length || !isChecklistReviewCurrent(review, context)) {
          return { ok: false, reason: 'invalid' };
        }

        const outcome = await repository.applyCheckIn(requestId, attempt.id, review.dayKey, items);
        if (outcome === 'stale') return { ok: false, reason: 'invalid' };
        await reloadLogs();
        return OK;
      } catch {
        return { ok: false, reason: 'error' };
      }
    },

    async setTaskValue(taskId, dayKey, value, text) {
      const task = taskById(taskId);
      if (!task) return { ok: false, reason: 'invalid' };
      const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
      const existing = findLog(get().logs, taskId, dayKey);
      return writeLog(task, dayKey, safe, text === undefined ? (existing?.text ?? null) : text);
    },

    async stepCounter(taskId, dayKey, direction) {
      const task = taskById(taskId);
      if (!task || task.type !== 'counter') return { ok: false, reason: 'invalid' };
      const current = findLog(get().logs, taskId, dayKey)?.value ?? 0;
      const step = task.step ?? 1;
      const next = Math.max(0, Math.round((current + direction * step) * 1000) / 1000);
      const target = taskTarget(task);
      const result = await writeLog(task, dayKey, next, null);
      if (result.ok) (current < target && next >= target ? hapticSuccess : hapticTap)();
      return result;
    },

    async toggleTimer(taskId, dayKey) {
      const task = taskById(taskId);
      if (!task || task.type !== 'timer') return { ok: false, reason: 'invalid' };
      const log = findLog(get().logs, taskId, dayKey);
      const now = nowMs();
      if (log?.timerStartedAt) {
        const elapsed = Math.max(0, Math.round((now - log.timerStartedAt) / 1000));
        const value = log.value + elapsed;
        const result = await writeLog(task, dayKey, value, log.text, null);
        if (result.ok)
          (log.value < taskTarget(task) * 60 && value >= taskTarget(task) * 60
            ? hapticSuccess
            : hapticTap)();
        return result;
      }
      const result = await writeLog(task, dayKey, log?.value ?? 0, log?.text ?? null, now);
      if (result.ok) hapticTap();
      return result;
    },

    async saveDayNote(dayKey, text) {
      const { attempt } = get();
      if (!attempt) return { ok: false, reason: 'invalid' };
      if (!canWriteDay(dayKey)) return { ok: false, reason: 'invalid' };
      await requireRepos().notes.upsert(attempt.id, dayKey, text.slice(0, 2000));
      await reloadLogs();
      return OK;
    },

    async addPhoto(dayKey, taskId, picked) {
      const { attempt } = get();
      if (!attempt) return { ok: false, reason: 'invalid' };
      if (!canWriteDay(dayKey)) return { ok: false, reason: 'invalid' };
      try {
        const stored = await storePhoto(picked.uri, picked.width, picked.height);
        const photo = await requireRepos().photos.create({
          attemptId: attempt.id,
          dayKey,
          taskId,
          fileName: stored.fileName,
          width: stored.width,
          height: stored.height,
        });
        const task = taskId ? taskById(taskId) : undefined;
        if (task) await writeLog(task, dayKey, 1, photo.id);
        else await reloadLogs();
        hapticSuccess();
        return OK;
      } catch (e) {
        return { ok: false, reason: 'error', message: e instanceof Error ? e.message : String(e) };
      }
    },

    async removePhoto(photoId) {
      const photo = get().photos.find((p) => p.id === photoId);
      if (!photo) return { ok: false, reason: 'invalid' };
      const r = requireRepos();
      await r.photos.remove(photo.id);
      deletePhotoFile(photo.fileName);
      // If this photo satisfied a photo task, that task is no longer done.
      const { attempt } = get();
      const log = photo.taskId ? findLog(get().logs, photo.taskId, photo.dayKey) : undefined;
      if (attempt && log && log.text === photo.id && attempt.id === photo.attemptId) {
        const other = get().photos.find(
          (p) =>
            p.id !== photo.id &&
            p.attemptId === photo.attemptId &&
            p.dayKey === photo.dayKey &&
            p.taskId === photo.taskId,
        );
        await r.logs.upsert({
          attemptId: attempt.id,
          dayKey: photo.dayKey,
          taskId: log.taskId,
          value: other ? 1 : 0,
          text: other?.id ?? null,
          source: 'manual',
        });
      }
      await reload();
      return OK;
    },

    async saveMaterial(input) {
      const { attempt, materials } = get();
      if (!attempt) return { ok: false, reason: 'invalid' };
      if (!canWriteDay(input.dayKey)) return { ok: false, reason: 'invalid' };
      const task = attempt.definition.tasks.find((t) => t.id === input.taskId && t.logMaterial);
      if (!task) return { ok: false, reason: 'invalid' };

      const name = input.name.trim();
      if (!name || name.length > READING_LIMITS.maxNameLength) {
        return { ok: false, reason: 'invalid' };
      }

      const urlResult = normalizeMaterialUrl(input.url);
      if (!urlResult.ok) return { ok: false, reason: 'invalid' };

      const pages =
        input.pages === null
          ? null
          : Number.isInteger(input.pages) && input.pages >= 0
            ? input.pages
            : undefined;
      if (pages === undefined) return { ok: false, reason: 'invalid' };

      const genre = normalizeGenre(input.genre);
      const r = requireRepos();

      if (input.id) {
        const existing = materials.find((m) => m.id === input.id);
        if (
          !existing ||
          existing.attemptId !== attempt.id ||
          existing.dayKey !== input.dayKey ||
          existing.taskId !== input.taskId
        ) {
          return { ok: false, reason: 'invalid' };
        }
        await r.materials.update(input.id, {
          name,
          url: urlResult.url,
          pages,
          genre,
          summary: input.summary.trim() || null,
        });
        if (existing.pages !== null || pages !== null) {
          if (task.type === 'counter') {
            const log = findLog(get().logs, input.taskId, input.dayKey);
            await writeLog(
              task,
              input.dayKey,
              counterValueAfterMaterial(log?.value ?? 0, existing.pages, pages),
              log?.text ?? null,
            );
          } else {
            await reloadLogs();
          }
        } else {
          await reloadLogs();
        }
        return { ok: true, id: input.id };
      }

      const countForDay = materials.filter(
        (m) => m.attemptId === attempt.id && m.dayKey === input.dayKey && m.taskId === input.taskId,
      ).length;
      if (countForDay >= READING_LIMITS.maxMaterialsPerTaskDay) {
        return { ok: false, reason: 'invalid' };
      }

      const created = await r.materials.create({
        attemptId: attempt.id,
        dayKey: input.dayKey,
        taskId: input.taskId,
        name,
        url: urlResult.url,
        pages,
        genre,
        summary: input.summary.trim() || null,
      });
      if (pages !== null && task.type === 'counter') {
        const log = findLog(get().logs, input.taskId, input.dayKey);
        await writeLog(
          task,
          input.dayKey,
          counterValueAfterMaterial(log?.value ?? 0, null, pages),
          log?.text ?? null,
        );
      } else {
        await reloadLogs();
      }
      return { ok: true, id: created.id };
    },

    async deleteMaterial(materialId) {
      const { attempt, materials } = get();
      if (!attempt) return { ok: false, reason: 'invalid' };
      const existing = materials.find((m) => m.id === materialId);
      if (!existing || existing.attemptId !== attempt.id || !canWriteDay(existing.dayKey)) {
        return { ok: false, reason: 'invalid' };
      }
      await requireRepos().materials.remove(materialId);
      const task = attempt.definition.tasks.find((t) => t.id === existing.taskId && t.logMaterial);
      if (task && task.type === 'counter' && existing.pages !== null) {
        const log = findLog(get().logs, existing.taskId, existing.dayKey);
        await writeLog(
          task,
          existing.dayKey,
          counterValueAfterMaterial(log?.value ?? 0, existing.pages, null),
          log?.text ?? null,
        );
      } else {
        await reloadLogs();
      }
      return OK;
    },

    async saveChallenge(definition, source) {
      const r = requireRepos();
      // Imports always get a fresh id so they never overwrite an existing challenge.
      const id = source === 'imported' || !definition.id ? newId() : definition.id;
      const existing = await r.challenges.get(id);
      if (existing?.source === 'builtin') return { ok: false, reason: 'invalid' };
      const saved = await r.challenges.save({ ...definition, id }, source);
      await reload();
      return { ok: true, id: saved.id };
    },

    async deleteChallenge(id) {
      await requireRepos().challenges.remove(id);
      await reload();
    },

    async saveReminder(input) {
      await requireRepos().reminders.upsert(input);
      await reload();
    },

    async saveExercise(input) {
      if (
        !isDayKey(input.dayKey) ||
        input.dayKey > todayKeyFor(get().settings, nowMs()) ||
        !exerciseActivities.includes(input.activity) ||
        !Number.isSafeInteger(input.minutes) ||
        input.minutes <= 0
      ) {
        throw new Error('Invalid exercise entry');
      }
      if (input.taskId) {
        const attempt = get().attempt;
        const task = attempt?.definition.tasks.find((t) => t.id === input.taskId);
        if (!attempt || !task || !isWorkoutTask(task) || input.dayKey < attempt.startDayKey) {
          throw new Error('Invalid exercise task');
        }
      }
      const sameDay = get().exerciseEntries.filter(
        (item) => item.dayKey === input.dayKey && item.id !== input.id,
      );
      if (exerciseLimitError(sameDay, input.minutes)) {
        throw new Error('Exercise limit reached');
      }
      const exercise = requireRepos().exercise;
      await exercise.save(input);
      set({ exerciseEntries: await exercise.list() });
    },

    async removeExercise(id) {
      const exercise = requireRepos().exercise;
      await exercise.remove(id);
      set({ exerciseEntries: await exercise.list() });
    },

    async syncHealth(fullHistory = false) {
      const { settings, attempt, evaluation, healthSyncing } = get();
      if (!settings.healthEnabled || healthSyncing) return;
      set({ healthSyncing: true });
      try {
        if (!(await appleHealthProvider.isAvailable())) {
          if (fullHistory) throw new Error('Apple Health is unavailable');
          return;
        }
        const r = requireRepos();
        const now = nowMs();
        const today = todayKeyFor(settings, now);
        const recent = addDays(today, -2);
        const stored = (await r.settings.getAll()).exerciseHealthLastDay;
        const logStart =
          typeof stored === 'string' && isDayKey(stored) && !fullHistory
            ? [recent, stored].sort(compareDayKeys)[0]!
            : fullHistory
              ? '1900-01-01'
              : (attempt?.startDayKey ?? recent);
        const taskStart = attempt ? [recent, attempt.startDayKey].sort(compareDayKeys)[1]! : recent;
        const first = [logStart, taskStart].sort(compareDayKeys)[0]!;
        const from = dayEndInstant(addDays(first, -1), settings.dayEndMinutes);
        const workouts = await appleHealthProvider.workoutsBetween(from, new Date(now));
        const byDay = groupByDay(workouts, (d) => logicalDayKey(d, settings.dayEndMinutes));
        if (!get().settings.healthEnabled) return;

        await r.exercise.importWorkouts(
          Array.from(byDay).flatMap(([dayKey, list]) =>
            dayKey > today
              ? []
              : list.flatMap((workout) => {
                  const minutes = workout.recordedMinutes ?? workout.durationMinutes;
                  if (!Number.isFinite(minutes) || minutes <= 0) return [];
                  return [
                    {
                      dayKey,
                      activity: workout.activity ?? 'other',
                      minutes,
                      healthId: workout.id,
                      startedAt: workout.start.getTime(),
                    },
                  ];
                }),
          ),
        );
        if (workouts.length > 0) await r.settings.set('exerciseHealthLastDay', today);
        if (attempt && attempt.id === get().attempt?.id) {
          // Show each import in the drawer of the task it completed. Health
          // entries are never edited by hand, so the match alone decides.
          const links = healthTaskLinks(
            attempt.definition.tasks.filter(isWorkoutTask),
            byDay,
            attempt.startDayKey,
            today,
          );
          if (links.length) await r.exercise.linkHealthTasks(links);
        }
        set({ exerciseEntries: await r.exercise.list() });
        if (
          !attempt ||
          !evaluation ||
          evaluation.status !== 'active' ||
          attempt.id !== get().attempt?.id
        )
          return;
        const bound = attempt.definition.tasks.filter((task) => task.health);
        let changed = false;
        for (const [dayKey, list] of byDay) {
          if (
            compareDayKeys(dayKey, taskStart) < 0 ||
            compareDayKeys(dayKey, evaluation.todayKey) > 0
          )
            continue;
          for (const taskId of matchWorkouts(bound, list)) {
            const existing = findLog(get().logs, taskId, dayKey);
            // A manual entry always wins: health never overrides the user.
            if (existing && (existing.source === 'manual' || existing.value >= 1)) continue;
            await r.logs.upsert({
              attemptId: attempt.id,
              dayKey,
              taskId,
              value: 1,
              source: 'health',
            });
            changed = true;
          }
        }
        if (changed) await reloadLogs();
      } catch (e) {
        if (fullHistory) throw e;
        console.warn('Health sync failed', e);
      } finally {
        set({ healthSyncing: false });
      }
    },

    async loadProduct() {
      if (get().productStatus === 'loading') return;
      set({ productStatus: 'loading' });
      try {
        const product = await entitlementService.provider.getProduct();
        set({ product, productStatus: product ? 'ready' : 'unavailable' });
      } catch {
        set({ productStatus: 'unavailable' });
      }
    },

    async purchase() {
      try {
        const outcome = await entitlementService.provider.purchase();
        if (outcome.kind === 'purchased') {
          set({ entitlementSnapshot: await entitlementService.markPurchased() });
          recompute();
        }
        return outcome;
      } catch (e) {
        return { kind: 'error', message: e instanceof Error ? e.message : String(e) };
      }
    },

    async restorePurchases() {
      try {
        const owned = await entitlementService.provider.restore();
        if (owned) {
          set({ entitlementSnapshot: await entitlementService.markPurchased() });
          recompute();
        }
        return owned;
      } catch {
        return false;
      }
    },

    async devSetTimeOffset(ms) {
      if (!__DEV__) return;
      await get().updateSettings({ devTimeOffsetMs: ms });
    },

    async devResetAll() {
      if (!__DEV__) return;
      await requireRepos().wipeAll();
      deleteAllPhotoFiles();
      await cancelAllReminders();
      clearWidgetSummary();
      setDevTimeOffset(0);
      repos = null;
      await deleteAppDatabase().catch(() => {});
      set({ settings: DEFAULT_SETTINGS });
      await get().boot();
    },

    async devSeedDemo() {
      if (!__DEV__) return;
      // DEV ONLY: fills the active attempt with plausible history for UI work.
      const { attempt, evaluation } = get();
      if (!attempt || !evaluation) return;
      const r = requireRepos();
      const start = addDays(evaluation.todayKey, -20);
      await r.attempts.updateStart(attempt.id, start);
      for (let i = 0; i < 20; i += 1) {
        const dayKey = addDays(start, i);
        for (const task of attempt.definition.tasks) {
          const full =
            task.type === 'counter'
              ? taskTarget(task)
              : task.type === 'timer'
                ? taskTarget(task) * 60
                : 1;
          const text = task.type === 'note' ? 'Dev seed' : null;
          await r.logs.upsert({
            attemptId: attempt.id,
            dayKey,
            taskId: task.id,
            value: full,
            text,
            source: 'manual',
          });
        }
      }
      await reload();
    },
  };
});

export { formatDayEnd };
