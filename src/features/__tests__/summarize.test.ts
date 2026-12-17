import { summarize } from '../summarize';

it('joins short lists as they are', () => {
  expect(summarize(['Deep Work', 'Atomic Habits'])).toBe('Deep Work, Atomic Habits');
});

it('cuts long lists with an ellipsis within the limit', () => {
  const text = summarize(Array.from({ length: 20 }, (_, i) => `Limit test ${i + 1}`));
  expect(text.length).toBeLessThanOrEqual(80);
  expect(text.endsWith('…')).toBe(true);
  expect(text).not.toMatch(/,\s*…$/);
});

it('never leaves a dangling comma before the ellipsis', () => {
  expect(summarize(['abcd', 'efgh'], 6)).toBe('abcd…');
});
