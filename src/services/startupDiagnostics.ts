export const startupIntegrationIds = [
  'notifications',
  'reminders',
  'siri',
  'storekit',
  'widget',
  'healthkit',
] as const;
export type StartupIntegrationId = (typeof startupIntegrationIds)[number];

export const STARTUP_DIAGNOSTICS_ENABLED = process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS === '1';

const integrations = new Map<StartupIntegrationId, () => void | Promise<void>>();

/** Register a startup integration so diagnostic builds can invoke it on demand. */
export function registerStartupIntegration(
  id: StartupIntegrationId,
  run: () => void | Promise<void>,
): void {
  integrations.set(id, run);
}

/** Run one integration from the diagnostic screen. */
export async function runStartupIntegration(id: StartupIntegrationId): Promise<void> {
  const run = integrations.get(id);
  if (!run) throw new Error(`Startup integration not registered: ${id}`);
  await run();
}

/** Start all selected checks together and wait for each to settle. */
export async function runAllStartupIntegrations(healthEnabled: boolean): Promise<void> {
  const ids = startupIntegrationIds.filter((id) => id !== 'healthkit' || healthEnabled);
  const results = await Promise.allSettled(ids.map(runStartupIntegration));
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
}
