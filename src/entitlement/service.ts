import { APP_CONFIG } from '@/config/app';
import { dayEndInstant, logicalDayKey } from '@/engine/dayKey';

import { keychainStorage, type EntitlementStorage } from './keychain';
import {
  evaluateEntitlement,
  MS_PER_DAY,
  observe,
  type EntitlementConfig,
  type EntitlementSnapshot,
  type EntitlementState,
} from './machine';
import { createDevMockProvider } from './providers/devMock';
import { createStoreKitProvider } from './providers/storeKit';
import type { PurchaseProvider } from './providers/types';

export function entitlementConfig(dayEndMinutes: number): EntitlementConfig {
  return {
    trialDays: APP_CONFIG.entitlement.trialDays,
    noticeDays: APP_CONFIG.entitlement.paywallNoticeDays,
    // The trial ends at the user's day boundary, never in the middle of a day.
    alignTrialEnd: (raw) =>
      dayEndInstant(logicalDayKey(new Date(raw), dayEndMinutes), dayEndMinutes).getTime(),
  };
}

export function computeEntitlement(
  snapshot: EntitlementSnapshot,
  now: number,
  dayEndMinutes: number,
): EntitlementState {
  return evaluateEntitlement(snapshot, now, entitlementConfig(dayEndMinutes));
}

/** Persists trial/purchase records and talks to the store provider. */
export class EntitlementService {
  private snapshot: EntitlementSnapshot = {
    firstLaunchAt: null,
    purchased: false,
    lastSeenAt: null,
  };

  constructor(
    private readonly storage: EntitlementStorage,
    readonly provider: PurchaseProvider,
  ) {}

  /** Reads the Keychain, records first launch if needed, bumps the high-water mark. */
  async load(now: number): Promise<EntitlementSnapshot> {
    try {
      this.snapshot = await this.storage.read();
    } catch {
      // Keychain unavailable (rare, e.g. before first unlock): treat as fresh, write nothing.
      return this.snapshot;
    }
    return this.observe(now);
  }

  async observe(now: number): Promise<EntitlementSnapshot> {
    const next = observe(this.snapshot, now);
    const changed =
      next.firstLaunchAt !== this.snapshot.firstLaunchAt ||
      (next.lastSeenAt ?? 0) - (this.snapshot.lastSeenAt ?? 0) > 60_000;
    this.snapshot = next;
    if (changed) await this.storage.write(next).catch(() => {});
    return next;
  }

  async markPurchased(): Promise<EntitlementSnapshot> {
    this.snapshot = { ...this.snapshot, purchased: true };
    await this.storage.write(this.snapshot);
    return this.snapshot;
  }

  get current(): EntitlementSnapshot {
    return this.snapshot;
  }

  /** Dev tools: rewrite the trial clock. */
  async devSet(snapshot: EntitlementSnapshot): Promise<EntitlementSnapshot> {
    this.snapshot = snapshot;
    await this.storage.write(snapshot);
    return snapshot;
  }

  devExpiredSnapshot(now: number): EntitlementSnapshot {
    const firstLaunchAt = now - (APP_CONFIG.entitlement.trialDays + 1) * MS_PER_DAY;
    return { firstLaunchAt, purchased: false, lastSeenAt: now };
  }
}

const useMockStore = __DEV__ && process.env.EXPO_PUBLIC_MOCK_STORE === '1';

export const entitlementService = new EntitlementService(
  keychainStorage,
  useMockStore
    ? createDevMockProvider(APP_CONFIG.iap.productId)
    : createStoreKitProvider(APP_CONFIG.iap.productId),
);
