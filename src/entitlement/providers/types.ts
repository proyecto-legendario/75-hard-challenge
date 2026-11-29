/**
 * Store abstraction. The app depends only on this interface; StoreKit via
 * expo-iap is today's implementation and can be swapped without touching UI.
 */
export interface ProductInfo {
  id: string;
  /** Localized price string from the store, e.g. "$14.99" or "14,99 €". */
  displayPrice: string;
  title: string;
  description: string;
}

export type PurchaseOutcome =
  | { kind: 'purchased' }
  | { kind: 'cancelled' }
  /** Ask to Buy / SCA: approval happens later and arrives through onOwned. */
  | { kind: 'pending' }
  | { kind: 'error'; message: string };

export interface PurchaseProvider {
  /** Connects to the store. `onOwned` fires whenever ownership is confirmed (incl. replays). */
  init(onOwned: () => void): Promise<void>;
  getProduct(): Promise<ProductInfo | null>;
  purchase(): Promise<PurchaseOutcome>;
  /** Re-syncs with the store; resolves true when the product is owned. */
  restore(): Promise<boolean>;
  /** Cheap ownership check without prompting the user. */
  isOwned(): Promise<boolean>;
  dispose(): void;
}
