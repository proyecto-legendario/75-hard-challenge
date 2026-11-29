import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import {
  Button,
  EmptyState,
  Row,
  Screen,
  ScreenTitle,
  Section,
  Text,
  Thumbnail,
} from '@/components';
import { diffDays } from '@/engine/dayKey';
import { usePhotoCapture } from '@/features/DayChecklist';
import { useGate } from '@/features/useGate';
import { useI18n } from '@/i18n';
import { photoUri } from '@/services/photos';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

const COLUMNS = 3;

export default function Photos() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const gate = useGate();
  const capture = usePhotoCapture();
  const photos = useAppStore((s) => s.photos);
  const attempts = useAppStore((s) => s.attempts);
  const attempt = useAppStore((s) => s.attempt);
  const evaluation = useAppStore((s) => s.evaluation);

  // Newest attempt first, newest photo first within it.
  const groups = useMemo(() => {
    return attempts
      .map((a) => ({
        attempt: a,
        photos: photos.filter((p) => p.attemptId === a.id).reverse(),
      }))
      .filter((g) => g.photos.length > 0);
  }, [attempts, photos]);

  const canAdd = attempt && evaluation?.status === 'active' && evaluation.today;
  const photoTaskId = attempt?.definition.tasks.find((task) => task.type === 'photo')?.id ?? null;

  return (
    <Screen edgeTop>
      <ScreenTitle
        title={t('tabs.photos')}
        right={
          photos.length >= 2 ? (
            <Button
              label={t('photos.compare')}
              size="small"
              variant="secondary"
              onPress={() => router.push('/photos/compare')}
            />
          ) : undefined
        }
      />
      {canAdd ? (
        <Button
          label={t('photos.addToday')}
          icon="camera.fill"
          block
          onPress={() => gate('checkIn', () => capture(evaluation.todayKey, photoTaskId))}
        />
      ) : null}
      {groups.length === 0 ? (
        <EmptyState
          icon="photo.on.rectangle"
          title={t('photos.emptyTitle')}
          body={t('photos.emptyBody')}
        />
      ) : (
        groups.map((g) => (
          <Section
            key={g.attempt.id}
            title={t('photos.attemptHeader', {
              number: g.attempt.attemptNumber,
              name: i18n.localize(g.attempt.definition.name),
            })}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm }}>
              {g.photos.map((p) => {
                const day = diffDays(g.attempt.startDayKey, p.dayKey) + 1;
                const label = t('photos.dayLabel', { day, date: i18n.formatDay(p.dayKey) });
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="imagebutton"
                    accessibilityLabel={label}
                    onPress={() => router.push({ pathname: '/photos/[id]', params: { id: p.id } })}
                    style={{ width: `${100 / COLUMNS - 3}%`, gap: theme.space.xxs }}
                  >
                    <Thumbnail uri={photoUri(p.fileName)} aspect={3 / 4} />
                    <Row>
                      <Text variant="caption" color="textMuted" numberOfLines={1}>
                        {t('photos.dayShort', { day })}
                      </Text>
                    </Row>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        ))
      )}
    </Screen>
  );
}
