import { requestAuthorization } from '@kingstinct/react-native-healthkit';

import { appleHealthProvider } from '../health/appleHealth';

jest.mock('@kingstinct/react-native-healthkit', () => ({
  requestAuthorization: jest.fn(),
  WorkoutTypeIdentifier: 'HKWorkoutTypeIdentifier',
  WorkoutActivityType: {},
}));

const request = jest.mocked(requestAuthorization);

it('requests read-only workout access without assuming Health granted it', async () => {
  request.mockResolvedValueOnce(true);
  await expect(appleHealthProvider.requestPermission()).resolves.toBe(true);
  expect(request).toHaveBeenCalledWith({ toRead: ['HKWorkoutTypeIdentifier'] });
});

it('keeps incomplete or timed-out authorization retryable', async () => {
  request
    .mockResolvedValueOnce(false)
    .mockRejectedValueOnce(new Error('Authorization session timed out'))
    .mockResolvedValueOnce(true);
  await expect(appleHealthProvider.requestPermission()).resolves.toBe(false);
  await expect(appleHealthProvider.requestPermission()).resolves.toBe(false);
  await expect(appleHealthProvider.requestPermission()).resolves.toBe(true);
});
