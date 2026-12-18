import { APP_CONFIG } from '@/config/app';

import { keychainStorage, type EntitlementStorage } from './keychain';
import type { EntitlementSnapshot } from './machine';
import { createDevMockProvider } from './providers/devMock';
import { createStoreKitProvider } from './providers/storeKit';
import type { PurchaseProvider } from './providers/types';

/** Persists the purchase record and talks to the store provider. */
export class EntitlementService {
  private snapshot: EntitlementSnapshot = { purchased: false };

  constructor(
    private readonly storage: EntitlementStorage,
    readonly provider: PurchaseProvider,
  ) {}

  /** Reads the Keychain; a missing or unreadable record stays free. */
  async load(): Promise<EntitlementSnapshot> {
    try {
      this.snapshot = await this.storage.read();
    } catch {
      // Keychain unavailable (rare, e.g. before first unlock): treat as free, write nothing.
    }
    return this.snapshot;
  }

  async markPurchased(): Promise<EntitlementSnapshot> {
    this.snapshot = { purchased: true };
    await this.storage.write(this.snapshot);
    return this.snapshot;
  }

  get current(): EntitlementSnapshot {
    return this.snapshot;
  }
}

const useMockStore = __DEV__ && process.env.EXPO_PUBLIC_MOCK_STORE === '1';

export const entitlementService = new EntitlementService(
  keychainStorage,
  useMockStore
    ? createDevMockProvider(APP_CONFIG.iap.productId)
    : createStoreKitProvider(APP_CONFIG.iap.productId),
);
