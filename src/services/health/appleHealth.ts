import {
  isHealthDataAvailableAsync,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutTypeIdentifier,
} from '@kingstinct/react-native-healthkit';

import type { HealthProvider, WorkoutSummary } from './types';

/** Apple Health (HealthKit) provider. Read-only: the app never writes health data. */
export const appleHealthProvider: HealthProvider = {
  id: 'apple-health',
  async isAvailable() {
    try {
      return await isHealthDataAvailableAsync();
    } catch {
      return false;
    }
  },
  async requestPermission() {
    // HealthKit never reveals whether read access was granted; a completed
    // request is the best signal available.
    return requestAuthorization({ toRead: [WorkoutTypeIdentifier] });
  },
  async workoutsBetween(start, end) {
    const samples = await queryWorkoutSamples({
      limit: 0,
      ascending: true,
      filter: { date: { startDate: start, endDate: end } },
    });
    return samples.map((s): WorkoutSummary => ({
      id: s.uuid,
      start: s.startDate,
      end: s.endDate,
      durationMinutes: Math.max(0, (s.endDate.getTime() - s.startDate.getTime()) / 60000),
      indoor: typeof s.metadata?.HKIndoorWorkout === 'boolean' ? s.metadata.HKIndoorWorkout : null,
    }));
  },
};
