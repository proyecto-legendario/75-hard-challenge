import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Icon, ListGroup, ListRow, Row, Text } from '@/components';
import type { ExerciseRecord } from '@/data/repositories';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

import { exerciseIcons } from './exerciseLog';

export function ExerciseRows({
  entries,
  editable = true,
}: {
  entries: readonly ExerciseRecord[];
  editable?: boolean;
}) {
  const { t, formatNumber } = useI18n();
  if (!entries.length) return null;

  return (
    <ListGroup>
      {entries.map((entry) => (
        <ListRow
          key={entry.id}
          title={t(`exercise.${entry.activity}`)}
          subtitle={t(entry.healthId ? 'exercise.appleHealth' : 'exercise.manual')}
          value={t('exercise.minutes', { minutes: formatNumber(entry.minutes) })}
          icon={exerciseIcons[entry.activity]}
          onPress={
            editable
              ? () => router.push({ pathname: '/exercise/add', params: { id: entry.id } })
              : undefined
          }
        />
      ))}
    </ListGroup>
  );
}

export function ExerciseDay({ dayKey }: { dayKey: string }) {
  const { t, formatNumber } = useI18n();
  const theme = useTheme();
  const entries = useAppStore((s) => s.exerciseEntries).filter((entry) => entry.dayKey === dayKey);
  const [expanded, setExpanded] = useState(false);
  const title = t('exercise.today');
  const total = entries.reduce((sum, entry) => sum + entry.minutes, 0);

  return (
    <View style={{ gap: theme.space.sm, paddingLeft: theme.space.sm }}>
      <Row style={{ paddingHorizontal: theme.space.xs }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((shown) => !shown)}
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            flex: 1,
            gap: theme.space.xs,
            minHeight: theme.sizes.hitTarget,
          }}
        >
          <Icon
            name={expanded ? 'chevron.down' : 'chevron.right'}
            size={theme.sizes.iconSmall}
            color="textMuted"
          />
          <Text variant="label" color="textMuted">
            {entries.length
              ? t('exercise.todayCount', { label: title, count: formatNumber(entries.length) })
              : title}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate('/exercise')}
          hitSlop={8}
        >
          <Text variant="caption" color="accent">
            {t('reading.seeAll')}
          </Text>
        </Pressable>
      </Row>
      {expanded ? (
        <>
          {entries.length ? (
            <Text variant="caption" color="textMuted">
              {t('exercise.total', { minutes: formatNumber(total) })}
            </Text>
          ) : null}
          <ExerciseRows entries={entries} />
          <Button
            label={t('exercise.widgetAdd')}
            icon="plus"
            variant="secondary"
            size="small"
            onPress={() => router.push('/exercise/add')}
          />
        </>
      ) : null}
    </View>
  );
}
