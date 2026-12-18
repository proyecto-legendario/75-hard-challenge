import { BUILTIN_TEMPLATES } from '@/challenges/templates';
import type { ChallengeDefinition } from '@/engine/types';

import { formatTime, parseTime } from './reminderPlan';

export type ReminderLevel = 'off' | 'basic' | 'general' | 'activity';
export const REMINDER_CATEGORIES = ['water', 'exercise', 'diet', 'reading', 'photo'] as const;
export type ReminderCategory = (typeof REMINDER_CATEGORIES)[number];

export const REMINDER_CAPS: Record<ReminderCategory, number> = {
  water: 8,
  exercise: 3,
  diet: 3,
  reading: 2,
  photo: 1,
};
export const GENERAL_REMINDER_CAP = 3;

export interface ReminderPreferences {
  level: ReminderLevel;
  general: string[];
  activity: Record<ReminderCategory, string[]>;
}

export const DEFAULT_REMINDER_PREFERENCES: ReminderPreferences = {
  level: 'basic',
  general: ['09:00', '14:00', '19:00'],
  activity: {
    water: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'],
    exercise: ['07:30', '12:30', '17:30'],
    diet: ['08:30', '13:30', '19:30'],
    reading: ['16:00', '20:00'],
    photo: ['18:00'],
  },
};

export function reminderCategoryTaskIds(
  definition: ChallengeDefinition,
  category: ReminderCategory,
): string[] {
  if (!BUILTIN_TEMPLATES.some((template) => template.id === definition.id)) return [];
  return definition.tasks
    .filter((task) =>
      category === 'exercise'
        ? ['workout', 'workout-outdoor', 'workout-2'].includes(task.id)
        : task.id === category,
    )
    .map((task) => task.id);
}

export function getReminderCategories(definition: ChallengeDefinition): ReminderCategory[] {
  return REMINDER_CATEGORIES.filter(
    (category) => reminderCategoryTaskIds(definition, category).length > 0,
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parseTimes(value: unknown, fallback: string[], cap: number): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const minutes = value.flatMap((time) => {
    const parsed = typeof time === 'string' ? parseTime(time) : null;
    return parsed === null ? [] : [parsed];
  });
  return [...new Set(minutes)]
    .sort((a, b) => a - b)
    .slice(0, cap)
    .map(formatTime);
}

export function parseReminderPreferences(value: unknown): ReminderPreferences {
  const raw = asRecord(value);
  const activity = asRecord(raw.activity);
  const defaults = DEFAULT_REMINDER_PREFERENCES;
  const level = raw.level;
  return {
    level: level === 'off' || level === 'general' || level === 'activity' ? level : 'basic',
    general: parseTimes(raw.general, defaults.general, GENERAL_REMINDER_CAP),
    activity: {
      water: parseTimes(activity.water, defaults.activity.water, REMINDER_CAPS.water),
      exercise: parseTimes(activity.exercise, defaults.activity.exercise, REMINDER_CAPS.exercise),
      diet: parseTimes(activity.diet, defaults.activity.diet, REMINDER_CAPS.diet),
      reading: parseTimes(activity.reading, defaults.activity.reading, REMINDER_CAPS.reading),
      photo: parseTimes(activity.photo, defaults.activity.photo, REMINDER_CAPS.photo),
    },
  };
}
