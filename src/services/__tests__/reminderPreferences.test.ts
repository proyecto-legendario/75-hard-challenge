import { BUILTIN_TEMPLATES } from '@/challenges/templates';

import {
  DEFAULT_REMINDER_PREFERENCES,
  getReminderCategories,
  parseReminderPreferences,
  reminderCategoryTaskIds,
} from '../reminderPreferences';

describe('reminder preferences', () => {
  it('gives existing installs Basic with the three general and seventeen activity slots available', () => {
    expect(parseReminderPreferences(undefined)).toEqual(DEFAULT_REMINDER_PREFERENCES);
    const { general, activity } = parseReminderPreferences(undefined);
    expect(general).toEqual(['09:00', '14:00', '19:00']);
    expect(Object.values(activity).flat()).toHaveLength(17);
  });

  it('validates, sorts and deduplicates times and preserves disabled categories', () => {
    const parsed = parseReminderPreferences({
      level: 'activity',
      general: ['25:00', '9:00', '09:00', '08:00', '11:00', '14:00'],
      activity: { exercise: ['21:00', '18:00', '17:00', '07:00'], photo: [] },
    });
    expect(parsed.general).toEqual(['08:00', '09:00', '11:00']);
    expect(parsed.activity.exercise).toEqual(['07:00', '17:00', '18:00']);
    expect(parsed.activity.photo).toEqual([]);
  });

  it('groups both Hard workouts and keeps custom challenges on manual reminders', () => {
    const hard = BUILTIN_TEMPLATES[0]!;
    const soft = BUILTIN_TEMPLATES[2]!;
    expect(reminderCategoryTaskIds(hard, 'exercise')).toEqual(['workout-outdoor', 'workout-2']);
    expect(getReminderCategories(soft)).not.toContain('photo');
    expect(getReminderCategories({ ...hard, id: 'custom' })).toEqual([]);
  });
});
