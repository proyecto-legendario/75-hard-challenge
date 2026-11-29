import { router } from 'expo-router';

import { EmptyState, ListGroup, ListRow, Screen, Text } from '@/components';
import type { AttemptStatusRecord } from '@/data/repositories';
import { useI18n, type MessageKey } from '@/i18n';
import { useAppStore } from '@/state/appStore';

const STATUS_KEY: Record<AttemptStatusRecord, MessageKey> = {
  active: 'attempts.statusActive',
  completed: 'attempts.statusCompleted',
  failed: 'attempts.statusFailed',
  abandoned: 'attempts.statusAbandoned',
};

export default function Attempts() {
  const i18n = useI18n();
  const { t } = i18n;
  const attempts = useAppStore((s) => s.attempts);

  if (attempts.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="clock.arrow.circlepath"
          title={t('attempts.emptyTitle')}
          body={t('attempts.emptyBody')}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      <Text variant="callout" color="textMuted">
        {t('attempts.intro')}
      </Text>
      <ListGroup>
        {attempts.map((a) => (
          <ListRow
            key={a.id}
            title={t('attempts.row', {
              number: a.attemptNumber,
              name: i18n.localize(a.definition.name),
            })}
            subtitle={t('attempts.rowDetail', {
              difficulty: i18n.localize(a.difficulty.name),
              from: i18n.formatDay(a.startDayKey, 'full'),
            })}
            value={t(STATUS_KEY[a.status])}
            onPress={() => router.push({ pathname: '/attempts/[id]', params: { id: a.id } })}
          />
        ))}
      </ListGroup>
    </Screen>
  );
}
