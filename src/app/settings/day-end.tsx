import { Icon, ListGroup, ListRow, Screen, Text } from '@/components';
import { MAX_DAY_END_MINUTES, MIN_DAY_END_MINUTES } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

const OPTIONS = Array.from(
  { length: (MAX_DAY_END_MINUTES - MIN_DAY_END_MINUTES) / 60 + 1 },
  (_, i) => MIN_DAY_END_MINUTES + i * 60,
);

export default function DayEnd() {
  const i18n = useI18n();
  const { t } = i18n;
  const dayEnd = useAppStore((s) => s.settings.dayEndMinutes);
  const updateSettings = useAppStore((s) => s.updateSettings);
  return (
    <Screen>
      <Text variant="callout" color="textMuted">
        {t('dayEnd.body')}
      </Text>
      <ListGroup>
        {OPTIONS.map((m) => (
          <ListRow
            key={m}
            title={i18n.formatMinutes(m)}
            subtitle={
              m === 0 ? t('dayEnd.midnight') : m < 0 ? t('dayEnd.evening') : t('dayEnd.lateNight')
            }
            onPress={() => void updateSettings({ dayEndMinutes: m })}
            right={m === dayEnd ? <Icon name="checkmark" color="accent" /> : undefined}
          />
        ))}
      </ListGroup>
      <Text variant="caption" color="textMuted">
        {t('dayEnd.note')}
      </Text>
    </Screen>
  );
}
