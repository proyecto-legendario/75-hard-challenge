import { router } from 'expo-router';
import { ActionSheetIOS, Alert, View } from 'react-native';

import { Button, Card, Pill, Row, Screen, Section, Text } from '@/components';
import type { ChallengeRecord } from '@/data/repositories';
import { useGate } from '@/features/useGate';
import { useI18n } from '@/i18n';
import { exportChallenge, pickChallengeFile } from '@/services/exportImport';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

export default function Challenges() {
  const i18n = useI18n();
  const { t, tp } = i18n;
  const theme = useTheme();
  const gate = useGate();
  const challenges = useAppStore((s) => s.challenges);
  const attempt = useAppStore((s) => s.attempt);
  const saveChallenge = useAppStore((s) => s.saveChallenge);
  const deleteChallenge = useAppStore((s) => s.deleteChallenge);

  const builtins = challenges.filter((c) => c.source === 'builtin');
  const mine = challenges.filter((c) => c.source !== 'builtin');

  const onImport = () =>
    gate('importChallenge', async () => {
      const result = await pickChallengeFile();
      if (result.kind === 'cancelled') return;
      if (result.kind === 'unreadable')
        return Alert.alert(t('import.failedTitle'), t('import.unreadable'));
      if (result.kind === 'invalid') {
        const newer = result.errors.some((e) => e.code === 'newer-version');
        return Alert.alert(
          t('import.failedTitle'),
          newer ? t('import.newer') : t('import.invalid', { count: result.errors.length }),
        );
      }
      const saved = await saveChallenge(result.definition, 'imported');
      if (saved.ok)
        Alert.alert(
          t('import.doneTitle'),
          t('import.doneBody', { name: i18n.localize(result.definition.name) }),
        );
      else if (saved.reason === 'locked')
        router.push({ pathname: '/paywall', params: { reason: 'locked' } });
    });

  const onMore = (c: ChallengeRecord) => {
    const name = i18n.localize(c.definition.name);
    const custom = c.source !== 'builtin';
    const options = [
      t('challenges.export'),
      custom ? t('challenges.edit') : t('challenges.duplicate'),
      ...(custom ? [t('common.delete')] : []),
      t('common.cancel'),
    ];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: name,
        options,
        cancelButtonIndex: options.length - 1,
        destructiveButtonIndex: custom ? 2 : undefined,
      },
      (i) => {
        if (i === 0) {
          void exportChallenge(c.definition, name, t('challenges.export')).catch(() =>
            Alert.alert(t('error.title'), t('share.failed')),
          );
        } else if (i === 1) {
          gate('createChallenge', () =>
            router.push({
              pathname: '/challenges/edit',
              params: custom ? { id: c.id } : { from: c.id },
            }),
          );
        } else if (custom && i === 2) {
          Alert.alert(t('challenges.deleteTitle', { name }), t('challenges.deleteBody'), [
            { text: t('common.cancel'), style: 'cancel' },
            {
              text: t('common.delete'),
              style: 'destructive',
              onPress: () => void deleteChallenge(c.id),
            },
          ]);
        }
      },
    );
  };

  const card = (c: ChallengeRecord) => {
    const isCurrent = attempt?.challengeId === c.id;
    return (
      <Card key={c.id}>
        <View style={{ gap: theme.space.sm }}>
          <Row>
            <Text variant="heading" style={{ flex: 1 }}>
              {i18n.localize(c.definition.name)}
            </Text>
            {isCurrent ? <Pill label={t('challenges.current')} /> : null}
          </Row>
          {c.definition.description ? (
            <Text variant="callout" color="textMuted">
              {i18n.localize(c.definition.description)}
            </Text>
          ) : null}
          <Text variant="caption" color="textMuted">
            {tp('common.days', c.definition.durationDays)} ·{' '}
            {tp('common.tasks', c.definition.tasks.length)}
          </Text>
          <Row gap="sm">
            <Button
              label={t('challenges.start')}
              size="small"
              onPress={() =>
                gate('startAttempt', () =>
                  router.push({ pathname: '/challenges/start', params: { id: c.id } }),
                )
              }
            />
            <Button
              label={t('challenges.more')}
              size="small"
              variant="secondary"
              onPress={() => onMore(c)}
            />
          </Row>
        </View>
      </Card>
    );
  };

  return (
    <Screen>
      <Section title={t('challenges.builtin')}>{builtins.map(card)}</Section>
      <Section title={t('challenges.yours')}>
        {mine.length === 0 ? (
          <Text variant="callout" color="textMuted">
            {t('challenges.yoursEmpty')}
          </Text>
        ) : (
          mine.map(card)
        )}
      </Section>
      <Row gap="sm">
        <Button
          label={t('challenges.create')}
          icon="plus"
          onPress={() => gate('createChallenge', () => router.push('/challenges/edit'))}
          style={{ flex: 1 }}
          block
        />
        <Button
          label={t('challenges.import')}
          icon="square.and.arrow.down"
          variant="secondary"
          onPress={onImport}
          style={{ flex: 1 }}
          block
        />
      </Row>
    </Screen>
  );
}
