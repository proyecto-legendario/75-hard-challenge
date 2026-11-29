import { router } from 'expo-router';
import { useCallback } from 'react';

import type { GatedFeature } from '@/entitlement/machine';
import { isUnlocked } from '@/entitlement/machine';
import { useAppStore } from '@/state/appStore';

/**
 * Runs `action` when `feature` is unlocked, otherwise opens the paywall.
 * UI never inspects purchase state directly; this goes through isUnlocked().
 */
export function useGate() {
  const entitlement = useAppStore((s) => s.entitlement);
  return useCallback(
    (feature: GatedFeature, action: () => void) => {
      if (isUnlocked(entitlement, feature)) action();
      else router.push({ pathname: '/paywall', params: { reason: 'locked' } });
    },
    [entitlement],
  );
}
