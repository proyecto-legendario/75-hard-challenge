import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { Button, EmptyState, Row, Screen, Text, Thumbnail } from '@/components';
import { diffDays } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { photoUri } from '@/services/photos';
import { useAppStore } from '@/state/appStore';

export default function PhotoDetail() {
  const i18n = useI18n();
  const { t } = i18n;
  const { id } = useLocalSearchParams<{ id: string }>();
  const photo = useAppStore((s) => s.photos.find((p) => p.id === id));
  const attempt = useAppStore((s) => s.attempts.find((a) => a.id === photo?.attemptId));
  const removePhoto = useAppStore((s) => s.removePhoto);

  if (!photo || !attempt) {
    return (
      <Screen>
        <EmptyState icon="photo" title={t('error.notFound')} />
      </Screen>
    );
  }
  const day = diffDays(attempt.startDayKey, photo.dayKey) + 1;
  const label = t('photos.dayLabel', { day, date: i18n.formatDay(photo.dayKey) });

  const onDelete = () =>
    Alert.alert(t('photos.deleteTitle'), t('photos.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => void removePhoto(photo.id).then(() => router.back()),
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: t('photos.dayShort', { day }) }} />
      <Screen>
        <Thumbnail
          uri={photoUri(photo.fileName)}
          aspect={photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 3 / 4}
          accessibilityLabel={label}
        />
        <Text variant="callout" color="textMuted">
          {label}
        </Text>
        <Row gap="sm">
          <Button
            label={t('share.action')}
            icon="square.and.arrow.up"
            onPress={() =>
              router.push({ pathname: '/share', params: { kind: 'photo', photoId: photo.id } })
            }
            style={{ flex: 1 }}
            block
          />
          <Button label={t('common.delete')} variant="secondary" onPress={onDelete} />
        </Row>
      </Screen>
    </>
  );
}
