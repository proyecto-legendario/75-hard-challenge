import {
  isHealthDataAvailableAsync,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutTypeIdentifier,
  WorkoutActivityType,
} from '@kingstinct/react-native-healthkit';

import type { ExerciseActivity } from '@/features/exerciseLog';

import type { HealthProvider, WorkoutSummary } from './types';

const activities: Partial<Record<WorkoutActivityType, ExerciseActivity>> = {
  [WorkoutActivityType.functionalStrengthTraining]: 'strength',
  [WorkoutActivityType.traditionalStrengthTraining]: 'strength',
  [WorkoutActivityType.walking]: 'walking',
  [WorkoutActivityType.running]: 'running',
  [WorkoutActivityType.basketball]: 'basketball',
  [WorkoutActivityType.hiking]: 'hiking',
  [WorkoutActivityType.cycling]: 'cycling',
  [WorkoutActivityType.swimming]: 'swimming',
};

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
    try {
      return await requestAuthorization({ toRead: [WorkoutTypeIdentifier] });
    } catch {
      // iOS may time out before presenting its permission sheet.
      return false;
    }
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
      activity: activities[s.workoutActivityType] ?? 'other',
      recordedMinutes: s.duration.quantity / 60,
      indoor: typeof s.metadata?.HKIndoorWorkout === 'boolean' ? s.metadata.HKIndoorWorkout : null,
    }));
  },
};
