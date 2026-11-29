import type { PurchaseProvider } from './types';

/**
 * Dev-build stand-in used when the store is unreachable from a simulator
 * without a StoreKit configuration. Never used in production builds.
 */
export function createDevMockProvider(productId: string): PurchaseProvider {
  let owned = false;
  let notify: () => void = () => {};
  return {
    async init(onOwned) {
      notify = onOwned;
    },
    async getProduct() {
      return {
        id: productId,
        displayPrice: '$14.99 (dev)',
        title: 'Lifetime unlock',
        description: 'Dev mock product',
      };
    },
    async purchase() {
      owned = true;
      notify();
      return { kind: 'purchased' };
    },
    async restore() {
      if (owned) notify();
      return owned;
    },
    async isOwned() {
      return owned;
    },
    dispose() {},
  };
}
