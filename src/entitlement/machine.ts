/**
 * Pure entitlement state machine. No I/O: the service feeds it the Keychain
 * snapshot and the current time.
 *
 *   (no record) ──first launch──► trial_active ──trial end──► trial_expired
 *                                     │                            │
 *                                     └──purchase / restore──► purchased ◄┘
 */

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface EntitlementSnapshot {
  /** Epoch ms of first launch; null before the service records it. */
  firstLaunchAt: number | null;
  purchased: boolean;
  /** Highest `now` ever observed; defeats setting the clock back to extend the trial. */
  lastSeenAt: number | null;
}

export interface EntitlementConfig {
  trialDays: number;
  /** Show the gentle paywall notice when this many days (or fewer) remain. */
  noticeDays: number;
  /**
   * Moves the raw trial end to the next day boundary so the trial never ends
   * mid-day. Identity when omitted.
   */
  alignTrialEnd?: (rawEndMs: number) => number;
}

export type EntitlementState =
  | { kind: 'purchased' }
  | {
      kind: 'trial_active';
      /** Whole or partial days left, rounded up; at least 1 while active. */
      daysLeft: number;
      endsAt: number;
      /** Within the notice window: offer the paywall (gently, once a day). */
      showNotice: boolean;
    }
  | { kind: 'trial_expired'; endedAt: number };

/** Features that a lapsed trial gates. Reading history is never gated. */
export type GatedFeature =
  | 'checkIn'
  | 'startAttempt'
  | 'createChallenge'
  | 'importChallenge'
  | 'viewHistory'
  | 'share'
  | 'export';

const ALWAYS_AVAILABLE: ReadonlySet<GatedFeature> = new Set(['viewHistory', 'share', 'export']);

export function effectiveNow(snapshot: EntitlementSnapshot, now: number): number {
  return snapshot.lastSeenAt !== null && snapshot.lastSeenAt > now ? snapshot.lastSeenAt : now;
}

export function trialEndsAt(firstLaunchAt: number, config: EntitlementConfig): number {
  const days = Math.max(0, config.trialDays);
  const raw = firstLaunchAt + days * MS_PER_DAY;
  const aligned = config.alignTrialEnd ? config.alignTrialEnd(raw) : raw;
  // Alignment may only extend the trial, never shorten it.
  return Math.max(raw, aligned);
}

export function evaluateEntitlement(
  snapshot: EntitlementSnapshot,
  now: number,
  config: EntitlementConfig,
): EntitlementState {
  if (snapshot.purchased) return { kind: 'purchased' };
  const at = effectiveNow(snapshot, now);
  const firstLaunchAt = snapshot.firstLaunchAt ?? at;
  const endsAt = trialEndsAt(firstLaunchAt, config);
  if (at >= endsAt) return { kind: 'trial_expired', endedAt: endsAt };
  const daysLeft = Math.max(1, Math.ceil((endsAt - at) / MS_PER_DAY));
  return {
    kind: 'trial_active',
    daysLeft,
    endsAt,
    showNotice: daysLeft <= Math.max(0, config.noticeDays),
  };
}

/** The single gate every feature check goes through. */
export function isUnlocked(state: EntitlementState, feature: GatedFeature): boolean {
  if (ALWAYS_AVAILABLE.has(feature)) return true;
  return state.kind === 'purchased' || state.kind === 'trial_active';
}

/** Next snapshot after observing `now` (bumps the high-water mark). */
export function observe(snapshot: EntitlementSnapshot, now: number): EntitlementSnapshot {
  const at = effectiveNow(snapshot, now);
  return {
    firstLaunchAt: snapshot.firstLaunchAt ?? now,
    purchased: snapshot.purchased,
    lastSeenAt: at,
  };
}
