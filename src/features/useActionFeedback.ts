import { router } from 'expo-router';
import { Alert } from 'react-native';

import { useI18n } from '@/i18n';
import type { ActionResult } from '@/state/appStore';

export function useActionFeedback() {
  const { t } = useI18n();
  return (result: ActionResult) => {
    if (result.ok) return;
    if (result.reason === 'locked')
      router.push({ pathname: '/paywall', params: { reason: 'locked' } });
    else if (result.reason === 'error')
      Alert.alert(t('error.title'), result.message ?? t('error.generic'));
  };
}
