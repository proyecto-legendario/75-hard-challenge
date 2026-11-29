import * as SecureStore from 'expo-secure-store';

import { APP_CONFIG } from '@/config/app';

import type { EntitlementSnapshot } from './machine';

/**
 * Keychain persistence for the entitlement snapshot. iOS keeps Keychain items
 * across app deletion, so reinstalling does not restart the trial.
 */
const KEYS = {
  firstLaunchAt: 'trial.firstLaunchAt',
  lastSeenAt: 'trial.lastSeenAt',
  purchased: 'purchase.lifetime',
} as const;

const options: SecureStore.SecureStoreOptions = {
  keychainService: APP_CONFIG.entitlement.keychainService,
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

function parseMs(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export interface EntitlementStorage {
  read(): Promise<EntitlementSnapshot>;
  write(snapshot: EntitlementSnapshot): Promise<void>;
}

export const keychainStorage: EntitlementStorage = {
  async read() {
    const [first, last, purchased] = await Promise.all([
      SecureStore.getItemAsync(KEYS.firstLaunchAt, options),
      SecureStore.getItemAsync(KEYS.lastSeenAt, options),
      SecureStore.getItemAsync(KEYS.purchased, options),
    ]);
    return {
      firstLaunchAt: parseMs(first),
      lastSeenAt: parseMs(last),
      purchased: purchased === 'true',
    };
  },
  async write(s) {
    const ops: Promise<void>[] = [
      SecureStore.setItemAsync(KEYS.purchased, String(s.purchased), options),
    ];
    ops.push(
      s.firstLaunchAt === null
        ? SecureStore.deleteItemAsync(KEYS.firstLaunchAt, options)
        : SecureStore.setItemAsync(KEYS.firstLaunchAt, String(s.firstLaunchAt), options),
    );
    ops.push(
      s.lastSeenAt === null
        ? SecureStore.deleteItemAsync(KEYS.lastSeenAt, options)
        : SecureStore.setItemAsync(KEYS.lastSeenAt, String(s.lastSeenAt), options),
    );
    await Promise.all(ops);
  },
};
