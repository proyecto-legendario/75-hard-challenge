import product from './product.json';

/**
 * Product configuration lives in `product.json` so `app.config.ts` (build
 * time) and the app (runtime) read the same values. Change the trial length,
 * product id, price reference or identifiers there and nowhere else.
 *
 * - `entitlement.trialDays`: free days from first launch.
 * - `entitlement.paywallNoticeDays`: start offering the paywall (once a day,
 *   dismissible) this many days before the trial ends.
 * - `iap.productId`: the non-consumable configured in App Store Connect.
 * - `iap.referencePriceUSD`: documentation only. The UI always shows
 *   StoreKit's localized price.
 * - `appGroup`: shared with the widget; must match
 *   `targets/widget/expo-target.config.js` (which reads it from app config).
 * - `notifications.maxPending`: iOS keeps at most 64 pending notifications.
 */
export const APP_CONFIG = product;

export type AppConfig = typeof APP_CONFIG;
