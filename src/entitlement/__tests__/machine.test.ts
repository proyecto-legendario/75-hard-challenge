import {
  evaluateEntitlement,
  isUnlocked,
  MS_PER_DAY,
  observe,
  trialEndsAt,
  type EntitlementConfig,
  type EntitlementSnapshot,
} from '../machine';

const CONFIG: EntitlementConfig = { trialDays: 10, noticeDays: 3 };
const T0 = Date.UTC(2026, 11, 15, 14, 0); // 2026-12-15 14:00Z
const H = 60 * 60 * 1000;

const fresh = (over: Partial<EntitlementSnapshot> = {}): EntitlementSnapshot => ({
  firstLaunchAt: T0,
  purchased: false,
  lastSeenAt: T0,
  ...over,
});

describe('trial lifecycle', () => {
  it('starts a full trial on first launch', () => {
    const s = evaluateEntitlement(
      { firstLaunchAt: null, purchased: false, lastSeenAt: null },
      T0,
      CONFIG,
    );
    expect(s).toEqual({
      kind: 'trial_active',
      daysLeft: 10,
      endsAt: T0 + 10 * MS_PER_DAY,
      showNotice: false,
    });
  });

  it('counts days left down, rounding up partial days', () => {
    const s = evaluateEntitlement(fresh(), T0 + 2 * MS_PER_DAY + H, CONFIG);
    expect(s.kind === 'trial_active' && s.daysLeft).toBe(8);
  });

  it('shows the gentle notice only inside the notice window', () => {
    const before = evaluateEntitlement(fresh(), T0 + 6 * MS_PER_DAY + H, CONFIG);
    expect(before.kind === 'trial_active' && before.showNotice).toBe(false);
    const inside = evaluateEntitlement(fresh(), T0 + 7 * MS_PER_DAY, CONFIG);
    expect(inside).toMatchObject({ kind: 'trial_active', daysLeft: 3, showNotice: true });
  });

  it('reports 1 day left in the final hour, never 0', () => {
    const s = evaluateEntitlement(fresh(), T0 + 10 * MS_PER_DAY - 1, CONFIG);
    expect(s).toMatchObject({ kind: 'trial_active', daysLeft: 1 });
  });

  it('expires exactly at the trial end', () => {
    const s = evaluateEntitlement(fresh(), T0 + 10 * MS_PER_DAY, CONFIG);
    expect(s).toEqual({ kind: 'trial_expired', endedAt: T0 + 10 * MS_PER_DAY });
  });

  it('treats a zero-day trial as immediately expired', () => {
    expect(evaluateEntitlement(fresh(), T0, { ...CONFIG, trialDays: 0 }).kind).toBe(
      'trial_expired',
    );
  });
});

describe('day-boundary alignment', () => {
  // Align to the next 03:00Z, standing in for the user's day end.
  const align = (ms: number) => {
    const d = new Date(ms);
    const boundary = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 3);
    return boundary > ms ? boundary : boundary + MS_PER_DAY;
  };
  const aligned: EntitlementConfig = { ...CONFIG, alignTrialEnd: align };

  it('extends the trial to the end of the logical day', () => {
    const end = trialEndsAt(T0, aligned);
    expect(end).toBe(Date.UTC(2026, 11, 26, 3));
    expect(evaluateEntitlement(fresh(), T0 + 10 * MS_PER_DAY + H, aligned).kind).toBe(
      'trial_active',
    );
    expect(evaluateEntitlement(fresh(), end, aligned).kind).toBe('trial_expired');
  });

  it('never lets alignment shorten the trial', () => {
    expect(trialEndsAt(T0, { ...CONFIG, alignTrialEnd: (ms) => ms - MS_PER_DAY })).toBe(
      T0 + 10 * MS_PER_DAY,
    );
  });
});

describe('purchase', () => {
  it('overrides any trial state', () => {
    expect(evaluateEntitlement(fresh({ purchased: true }), T0 + 400 * MS_PER_DAY, CONFIG)).toEqual({
      kind: 'purchased',
    });
  });
});

describe('clock tampering and reinstall', () => {
  it('ignores the clock being set back to extend the trial', () => {
    const seen = observe(fresh(), T0 + 11 * MS_PER_DAY);
    const s = evaluateEntitlement(seen, T0 + MS_PER_DAY, CONFIG);
    expect(s.kind).toBe('trial_expired');
  });

  it('keeps the trial running after a reinstall (Keychain survives)', () => {
    // Same Keychain snapshot read back after reinstall on day 4.
    const s = evaluateEntitlement(
      fresh({ lastSeenAt: T0 + 3 * MS_PER_DAY }),
      T0 + 4 * MS_PER_DAY,
      CONFIG,
    );
    expect(s).toMatchObject({ kind: 'trial_active', daysLeft: 6 });
  });

  it('records the first launch and the high-water mark', () => {
    const first = observe({ firstLaunchAt: null, purchased: false, lastSeenAt: null }, T0);
    expect(first).toEqual({ firstLaunchAt: T0, purchased: false, lastSeenAt: T0 });
    expect(observe(first, T0 - H).lastSeenAt).toBe(T0);
    expect(observe(first, T0 + H).lastSeenAt).toBe(T0 + H);
  });
});

describe('isUnlocked', () => {
  const expired = evaluateEntitlement(fresh(), T0 + 20 * MS_PER_DAY, CONFIG);
  const active = evaluateEntitlement(fresh(), T0, CONFIG);

  it('gates new check-ins and challenges after the trial', () => {
    expect(isUnlocked(expired, 'checkIn')).toBe(false);
    expect(isUnlocked(expired, 'startAttempt')).toBe(false);
    expect(isUnlocked(expired, 'createChallenge')).toBe(false);
    expect(isUnlocked(expired, 'importChallenge')).toBe(false);
  });

  it('never gates history, sharing or export', () => {
    for (const f of ['viewHistory', 'share', 'export'] as const) {
      expect(isUnlocked(expired, f)).toBe(true);
    }
  });

  it('unlocks everything during the trial and after purchase', () => {
    expect(isUnlocked(active, 'checkIn')).toBe(true);
    expect(isUnlocked({ kind: 'purchased' }, 'createChallenge')).toBe(true);
  });
});
