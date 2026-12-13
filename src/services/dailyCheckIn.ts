import { requireOptionalNativeModule } from 'expo';

export interface DailyCheckInDraft {
  id: string;
  title: string;
  operation: 'add' | 'set' | 'complete' | 'incomplete';
  amount?: number;
  createdAt: number;
}

interface DailyCheckInBridge {
  addListener(event: 'draftQueued' | 'openFormQueued', listener: () => void): { remove(): void };
  enqueueTestDraft?(title: string): Promise<void>;
  peekDraft(): Promise<string | null>;
  removeDraft(id: string): Promise<void>;
  takeOpenForm?(): Promise<string | null>;
}

export const dailyCheckInBridge = requireOptionalNativeModule<DailyCheckInBridge>('DailyCheckIn');

export async function peekDailyCheckInDraft(): Promise<DailyCheckInDraft | null> {
  const raw = await dailyCheckInBridge?.peekDraft();
  if (!raw) return null;
  const value = JSON.parse(raw) as Partial<DailyCheckInDraft>;
  if (
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt) ||
    (value.operation !== 'add' &&
      value.operation !== 'set' &&
      value.operation !== 'complete' &&
      value.operation !== 'incomplete') ||
    (value.amount !== undefined && typeof value.amount !== 'number')
  ) {
    return null;
  }
  return {
    ...value,
    id: value.id,
    title: value.title,
    operation: value.operation,
    createdAt: value.createdAt,
  };
}
