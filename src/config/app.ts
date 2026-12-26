import product from './product.json';

/**
 * Product configuration lives in `product.json` so `app.config.ts` (build
 * time) and the app (runtime) read the same values.
 *
 * - `appGroup`: shared with the widget; must match
 *   `targets/widget/expo-target.config.js` (which reads it from app config).
 * - `notifications.maxPending`: iOS keeps at most 64 pending notifications.
 */
export const APP_CONFIG = product;

export type AppConfig = typeof APP_CONFIG;
