import { router } from 'expo-router';

import { closeModal } from '../closeModal';

jest.mock('expo-router', () => ({
  router: { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

it('returns to the existing screen when opened inside Hardline', () => {
  jest.mocked(router.canGoBack).mockReturnValueOnce(true);
  closeModal();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

it('routes a cold widget launch through the onboarding or Today redirect', () => {
  jest.mocked(router.canGoBack).mockReturnValueOnce(false);
  closeModal();
  expect(router.replace).toHaveBeenCalledWith('/');
  expect(router.back).not.toHaveBeenCalled();
});
