import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Row, Screen, ShareCard, Text, Thumbnail } from '@/components';
import { APP_CONFIG } from '@/config/app';
import { diffDays } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { photoUri } from '@/services/photos';
import { shareView } from '@/services/share';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

export default function PhotoDetail() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const photo = useAppStore((s) => s.photos.find((p) => p.id === id));
  const attempt = useAppStore((s) => s.attempts.find((a) => a.id === photo?.attemptId));
  const removePhoto = useAppStore((s) => s.removePhoto);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [sharing, setSharing] = useState(false);

  if (!photo || !attempt) {
    return (
      <Screen>
        <EmptyState icon="photo" title={t('error.notFound')} />
      </Screen>
    );
  }
  const day = diffDays(attempt.startDayKey, photo.dayKey) + 1;
  const label = t('photos.dayLabel', { day, date: i18n.formatDay(photo.dayKey) });
  const uri = photoUri(photo.fileName);

  const onDelete = () =>
    Alert.alert(t('photos.deleteTitle'), t('photos.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => void removePhoto(photo.id).then(() => router.back()),
      },
    ]);

  const onShare = async () => {
    setSharing(true);
    try {
      await shareView(ref, t('share.title'));
    } catch {
      Alert.alert(t('error.title'), t('share.failed'));
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t('photos.dayShort', { day }) }} />
      <Screen>
        <Thumbnail
          uri={uri}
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
            loading={sharing}
            onPress={() => void onShare()}
            style={{ flex: 1 }}
            block
          />
          <Button label={t('common.delete')} variant="secondary" onPress={onDelete} />
        </Row>
        {/* Off-screen render target for the share image. */}
        <View
          style={{ position: 'absolute', left: -width * 2 }}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <ShareCard
            ref={ref}
            brand={APP_CONFIG.displayName}
            accessibilityLabel={label}
            content={{
              kind: 'photo',
              eyebrow: i18n.localize(attempt.definition.name),
              title: t('share.photoTitle', { day }),
              uri,
            }}
          />
        </View>
        <View style={{ height: theme.space.xl }} />
      </Screen>
    </>
  );
}
