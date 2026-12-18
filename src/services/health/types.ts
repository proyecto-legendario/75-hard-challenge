import type { ExerciseActivity } from '@/features/exerciseLog';

/**
 * Health data providers. Apple Health is the only v1 provider; Garmin or
 * others implement the same interface later.
 */
export interface WorkoutSummary {
  id: string;
  start: Date;
  end: Date;
  durationMinutes: number;
  activity?: ExerciseActivity;
  recordedMinutes?: number;
  /** null when the source does not say. */
  indoor: boolean | null;
}

export interface HealthProvider {
  readonly id: string;
  isAvailable(): Promise<boolean>;
  /** Shows the system permission sheet. Resolves true when the request completed. */
  requestPermission(): Promise<boolean>;
  workoutsBetween(start: Date, end: Date): Promise<WorkoutSummary[]>;
}
