import { evaluateEntitlement, isUnlocked } from '../machine';

describe('evaluateEntitlement', () => {
  it('stays free forever without a purchase', () => {
    expect(evaluateEntitlement({ purchased: false })).toEqual({ kind: 'free' });
  });

  it('marks a purchase as purchased', () => {
    expect(evaluateEntitlement({ purchased: true })).toEqual({ kind: 'purchased' });
  });
});

describe('isUnlocked', () => {
  it('gates only the share feature; everything else is free core (D14)', () => {
    expect(isUnlocked({ kind: 'free' }, 'share')).toBe(false);
    expect(isUnlocked({ kind: 'purchased' }, 'share')).toBe(true);
  });
});
