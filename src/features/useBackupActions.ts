import { useState } from 'react';
import { Alert } from 'react-native';

import { logicalDayKey } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';

/**
 * Back up and restore flows shared by Settings and onboarding (plan 029):
 * the share sheet for a backup, and pick → confirm → replace for a restore.
 */
export function useBackupActions() {
  const { t, formatDay, formatNumber } = useI18n();
  const exportBackup = useAppStore((s) => s.exportBackup);
  const pickBackup = useAppStore((s) => s.pickBackup);
  const restoreBackup = useAppStore((s) => s.restoreBackup);
  const cancelRestore = useAppStore((s) => s.cancelRestore);
  const [busy, setBusy] = useState(false);

  const backUp = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await exportBackup(t('backup.shareTitle'));
    } catch {
      Alert.alert(t('error.title'), t('backup.exportFailed'));
    } finally {
      setBusy(false);
    }
  };

  const replace = async (onRestored?: () => void) => {
    setBusy(true);
    try {
      await restoreBackup();
      Alert.alert(t('backup.restoredTitle'), t('backup.restoredBody'));
      onRestored?.();
    } catch {
      Alert.alert(t('error.title'), t('backup.restoreFailed'));
    } finally {
      setBusy(false);
    }
  };

  /** Picks a backup, shows what it holds and replaces all data on confirm. */
  const restore = async (onRestored?: () => void) => {
    if (busy) return;
    setBusy(true);
    let result: Awaited<ReturnType<typeof pickBackup>>;
    try {
      result = await pickBackup();
    } catch {
      result = { kind: 'invalid' };
    } finally {
      setBusy(false);
    }
    if (result.kind === 'cancelled') return;
    if (result.kind !== 'ok') {
      const message = {
        invalid: 'backup.invalid',
        newer: 'backup.newer',
        tooLarge: 'backup.tooLarge',
      } as const;
      Alert.alert(t('backup.restoreTitle'), t(message[result.kind]));
      return;
    }
    const { manifest, missingPhotos } = result.backup;
    const summary = t('backup.summary', {
      date: formatDay(logicalDayKey(new Date(manifest.createdAt), 0), 'full'),
      attempts: formatNumber(manifest.counts.attempts),
      logs: formatNumber(manifest.counts.logs),
      photos: formatNumber(manifest.counts.photos - missingPhotos),
    });
    const missing = missingPhotos
      ? `\n\n${t('backup.missingPhotos', { count: formatNumber(missingPhotos) })}`
      : '';
    Alert.alert(t('backup.confirmTitle'), `${summary}\n\n${t('backup.confirmBody')}${missing}`, [
      { text: t('common.cancel'), style: 'cancel', onPress: cancelRestore },
      {
        text: t('backup.replace'),
        style: 'destructive',
        onPress: () => void replace(onRestored),
      },
    ]);
  };

  return { backUp, restore, busy };
}
