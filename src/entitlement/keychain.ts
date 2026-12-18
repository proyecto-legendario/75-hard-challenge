import * as SecureStore from 'expo-secure-store';

import { APP_CONFIG } from '@/config/app';

import type { EntitlementSnapshot } from './machine';

/**
 * Keychain persistence for the purchase record. iOS keeps Keychain items
 * across app deletion, so a purchase survives reinstalling. The retired
 * `trial.*` keys are never read or written again.
 */
const KEYS = {
  purchased: 'purchase.lifetime',
} as const;

const options: SecureStore.SecureStoreOptions = {
  keychainService: APP_CONFIG.entitlement.keychainService,
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

export interface EntitlementStorage {
  read(): Promise<EntitlementSnapshot>;
  write(snapshot: EntitlementSnapshot): Promise<void>;
}

export const keychainStorage: EntitlementStorage = {
  async read() {
    const purchased = await SecureStore.getItemAsync(KEYS.purchased, options);
    return { purchased: purchased === 'true' };
  },
  async write(s) {
    await SecureStore.setItemAsync(KEYS.purchased, String(s.purchased), options);
  },
};
