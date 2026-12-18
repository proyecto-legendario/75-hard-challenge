/**
 * Pure entitlement state machine. No I/O: the service feeds it the Keychain
 * snapshot. A missing record reads as free, the safe default.
 */

export interface EntitlementSnapshot {
  purchased: boolean;
}

export type EntitlementState = { kind: 'free' } | { kind: 'purchased' };

/** Features that require a purchase; future paid features join this union. */
export type GatedFeature = 'share';

export function evaluateEntitlement(snapshot: EntitlementSnapshot): EntitlementState {
  return snapshot.purchased ? { kind: 'purchased' } : { kind: 'free' };
}

/** The single gate every feature check goes through. */
export function isUnlocked(state: EntitlementState, feature: GatedFeature): boolean {
  if (feature !== 'share') return true;
  return state.kind === 'purchased';
}
