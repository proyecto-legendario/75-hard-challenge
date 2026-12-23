import { requireOptionalNativeModule } from 'expo';

import { registerStartupIntegration, STARTUP_DIAGNOSTICS_ENABLED } from './startupDiagnostics';

export interface DailyCheckInDraft {
  id: string;
  title: string;
  operation: 'add' | 'set' | 'complete' | 'incomplete';
  amount?: number;
  createdAt: number;
}

type InboxEvent = 'draftQueued' | 'openFormQueued';

interface DailyCheckInBridge {
  addListener(event: InboxEvent, listener: () => void): { remove(): void };
  enqueueTestDraft?(title: string): Promise<void>;
  peekDraft(): Promise<string | null>;
  removeDraft(id: string): Promise<void>;
  takeOpenForm?(): Promise<string | null>;
}

export const dailyCheckInBridge = requireOptionalNativeModule<DailyCheckInBridge>('DailyCheckIn');

export function subscribeToSiriInbox(
  bridge: DailyCheckInBridge,
  event: InboxEvent,
  listener: () => void,
): { remove(): void } {
  return bridge.addListener(event, listener);
}

if (STARTUP_DIAGNOSTICS_ENABLED) {
  registerStartupIntegration('siri', async () => {
    const bridge = dailyCheckInBridge;
    if (!bridge) throw new Error('DailyCheckIn native module unavailable');

    const drafts = subscribeToSiriInbox(bridge, 'draftQueued', () => {});
    try {
      const forms = subscribeToSiriInbox(bridge, 'openFormQueued', () => {});
      try {
        await bridge.peekDraft();
      } finally {
        forms.remove();
      }
    } finally {
      drafts.remove();
    }
  });
}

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
