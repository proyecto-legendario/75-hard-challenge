import type { AttemptEvaluation, DayStatus } from '@/engine/types';
import type { ColorTokens } from '@/theme/tokens';

/**
 * Compact snapshot written to the App Group for the WidgetKit extension. The
 * widget never opens the database. Keep in sync with
 * targets/widget/Summary.swift (bump `v` on breaking changes).
 */
export const WIDGET_SUMMARY_VERSION = 2;
export const WIDGET_GRID_CELLS = 28;
export const WIDGET_MAX_TASKS = 5;

export interface WidgetPalette {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  complete: string;
  partial: string;
  missed: string;
  upcoming: string;
  today: string;
}

export interface WidgetSummary {
  v: number;
  generatedAt: number;
  /** When the logical day of this snapshot ends; after it the widget shows a fresh day. */
  dayEndsAt: number;
  state: 'none' | 'scheduled' | 'active' | 'completed' | 'failed';
  challengeName: string;
  dayNumber: number;
  durationDays: number;
  streak: number;
  done: number;
  total: number;
  tasks: { title: string; done: boolean }[];
  /** One char per cell: c complete, p partial, m missed, t today, u upcoming. */
  grid: string;
  todayGridIndex?: number;
  labels: {
    taskCount?: string;
    resetTaskCount?: string;
    tasksRemaining?: string;
    resetTasksRemaining?: string;
    day: string;
    of: string;
    streak: string;
    dayComplete: string;
    newDay: string;
    noChallenge: string;
    startsIn: string;
    finished: string;
    restart: string;
    readingAdd: string;
    exerciseAdd?: string;
  };
  colors: { light: WidgetPalette; dark: WidgetPalette };
}

const CELL: Record<DayStatus, string> = {
  complete: 'c',
  partial: 'p',
  missed: 'm',
  today: 't',
  upcoming: 'u',
};

export function widgetPalette(c: ColorTokens): WidgetPalette {
  return {
    background: c.background,
    surface: c.surface,
    text: c.text,
    textMuted: c.textMuted,
    accent: c.accent,
    onAccent: c.onAccent,
    complete: c.heatComplete,
    partial: c.heatPartial,
    missed: c.heatMissed,
    upcoming: c.heatUpcoming,
    today: c.heatToday,
  };
}

/**
 * Grid window of 28 cells (4 weeks). Today sits on the third row once enough
 * history exists, so the widget shows recent history plus a week ahead.
 */
function widgetGridWindow(evaluation: AttemptEvaluation) {
  const cells = evaluation.timeline;
  const todayIndex = cells.findIndex((c) => c.dayKey === evaluation.todayKey);
  const anchor = todayIndex >= 0 ? todayIndex : cells.length - 1;
  const start = Math.max(
    0,
    Math.min(anchor - (WIDGET_GRID_CELLS - 8), cells.length - WIDGET_GRID_CELLS),
  );
  const grid = cells
    .slice(start, start + WIDGET_GRID_CELLS)
    .map((c) => CELL[c.status])
    .join('');
  return { grid, todayGridIndex: todayIndex >= 0 ? todayIndex - start : undefined };
}

export function widgetGrid(evaluation: AttemptEvaluation): string {
  return widgetGridWindow(evaluation).grid;
}

export interface BuildWidgetInput {
  now: number;
  dayEndsAt: number;
  evaluation: AttemptEvaluation | null;
  challengeName: string;
  tasks: { title: string; done: boolean; optional: boolean }[];
  labels: WidgetSummary['labels'];
  light: ColorTokens;
  dark: ColorTokens;
}

export function buildWidgetSummary(input: BuildWidgetInput): WidgetSummary {
  const e = input.evaluation;
  const required = input.tasks.filter((t) => !t.optional);
  return {
    v: WIDGET_SUMMARY_VERSION,
    generatedAt: input.now,
    dayEndsAt: input.dayEndsAt,
    state: e ? e.status : 'none',
    challengeName: input.challengeName,
    dayNumber: e?.dayNumber ?? 0,
    durationDays: e?.durationDays ?? 0,
    streak: e?.currentStreak ?? 0,
    done: e?.today?.completedRequired ?? required.filter((t) => t.done).length,
    total: e?.today?.requiredCount ?? required.length,
    tasks: [...required.filter((t) => !t.done), ...required.filter((t) => t.done)]
      .slice(0, WIDGET_MAX_TASKS)
      .map((t) => ({ title: t.title, done: t.done })),
    ...(e ? widgetGridWindow(e) : { grid: '' }),
    labels: input.labels,
    colors: { light: widgetPalette(input.light), dark: widgetPalette(input.dark) },
  };
}
