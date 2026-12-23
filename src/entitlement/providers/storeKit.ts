import {
  endConnection,
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Purchase,
} from 'expo-iap';

import type { ProductInfo, PurchaseOutcome, PurchaseProvider } from './types';

type Pending = { resolve: (o: PurchaseOutcome) => void };
type ListenerError = Parameters<Parameters<typeof purchaseErrorListener>[0]>[0];

/**
 * StoreKit 2 through expo-iap. A single non-consumable unlocks the app.
 * StoreKit verifies transactions on device; there is no server (D10), so a
 * verified `purchased` transaction for our product id is the entitlement.
 */
export function createStoreKitProvider(productId: string): PurchaseProvider {
  let connected: Promise<boolean> | null = null;
  let pending: Pending | null = null;
  let onOwnedCallback: () => void = () => {};
  const subscriptions: { remove: () => void }[] = [];

  const ensureConnected = async () => {
    connected ??= initConnection().catch((e: unknown) => {
      connected = null;
      throw e;
    });
    return connected;
  };

  const settle = (outcome: PurchaseOutcome) => {
    pending?.resolve(outcome);
    pending = null;
  };

  const handlePurchase = async (purchase: Purchase) => {
    if (purchase.productId !== productId) return;
    if (purchase.purchaseState === 'pending') {
      settle({ kind: 'pending' });
      return;
    }
    if (purchase.purchaseState !== 'purchased') return;
    try {
      await finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Unfinished transactions replay on next launch; ownership still stands.
    }
    onOwnedCallback();
    settle({ kind: 'purchased' });
  };

  const handleError = (error: ListenerError) => {
    if (error.productId && error.productId !== productId) return;
    if (error.code === ErrorCode.UserCancelled) settle({ kind: 'cancelled' });
    else settle({ kind: 'error', message: error.message });
  };

  const owns = (purchases: readonly Purchase[]) =>
    purchases.some((p) => p.productId === productId && p.purchaseState === 'purchased');

  return {
    async init(onOwned) {
      onOwnedCallback = onOwned;
      if (subscriptions.length === 0) {
        subscriptions.push(purchaseUpdatedListener((p) => void handlePurchase(p)));
        subscriptions.push(purchaseErrorListener(handleError));
      }
      await ensureConnected();
    },
    async getProduct(): Promise<ProductInfo | null> {
      await ensureConnected();
      const products = await fetchProducts({ skus: [productId], type: 'in-app' });
      const items = products ?? [];
      const p =
        items.find((x) => x.id === productId) ?? (items.length === 1 ? items[0] : undefined);
      if (!p) {
        console.warn('StoreKit did not return the Hardline unlock product', {
          requestedProductId: productId,
          returnedProductIds: items.map((item) => item.id),
        });
        return null;
      }
      if (!p.displayPrice) {
        console.warn('StoreKit returned the Hardline unlock without a localized price', {
          productId: p.id,
          title: p.title,
        });
        return null;
      }
      return {
        id: p.id,
        displayPrice: p.displayPrice,
        title: p.displayName ?? p.title,
        description: p.description,
      };
    },
    async purchase() {
      await ensureConnected();
      settle({ kind: 'cancelled' }); // a stale request never blocks a new one
      return new Promise<PurchaseOutcome>((resolve) => {
        pending = { resolve };
        requestPurchase({ request: { apple: { sku: productId } }, type: 'in-app' }).catch(
          (e: unknown) =>
            settle({ kind: 'error', message: e instanceof Error ? e.message : String(e) }),
        );
      });
    },
    async restore() {
      await ensureConnected();
      await restorePurchases();
      const owned = owns(await getAvailablePurchases());
      if (owned) onOwnedCallback();
      return owned;
    },
    async isOwned() {
      await ensureConnected();
      return owns(await getAvailablePurchases());
    },
    dispose() {
      subscriptions.splice(0).forEach((s) => s.remove());
      settle({ kind: 'cancelled' });
      if (connected) void endConnection().catch(() => {});
      connected = null;
    },
  };
}
