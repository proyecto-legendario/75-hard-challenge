import { View } from 'react-native';

import { ChoiceCard } from '@/components/Controls';
import { useI18n } from '@/i18n';
import type { ReminderCategory, ReminderLevel } from '@/services/reminderPreferences';
import { useTheme } from '@/theme';

const levels = [
  ['basic', 'reminders.levelBasic', 'reminders.levelBasicBody'],
  ['general', 'reminders.levelGeneral', 'reminders.levelGeneralBody'],
  ['activity', 'reminders.levelActivity', 'reminders.levelActivityBody'],
  ['off', 'reminders.levelOff', 'reminders.levelOffBody'],
] as const;

export const reminderCategoryLabels = {
  water: 'reminders.water',
  exercise: 'reminders.exercise',
  diet: 'reminders.food',
  reading: 'reminders.reading',
  photo: 'reminders.photo',
} as const satisfies Record<ReminderCategory, string>;

export function ReminderLevels({
  level,
  onChange,
  includeOff = false,
}: {
  level: ReminderLevel;
  onChange: (level: ReminderLevel) => void;
  includeOff?: boolean;
}) {
  const { t } = useI18n();
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space.sm }}>
      {levels
        .filter(([value]) => includeOff || value !== 'off')
        .map(([value, title, body]) => (
          <ChoiceCard
            key={value}
            title={t(title)}
            subtitle={t(body)}
            selected={value === level}
            onPress={() => onChange(value)}
          />
        ))}
    </View>
  );
}
