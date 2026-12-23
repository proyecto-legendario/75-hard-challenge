export type StartupIntegrationId = 'notifications' | 'storekit' | 'healthkit' | 'widget' | 'siri';

export const STARTUP_DIAGNOSTICS_ENABLED = process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS === '1';

const integrations = new Map<StartupIntegrationId, () => void | Promise<void>>();

/** Register a startup integration so diagnostic builds can invoke it on demand. */
export function registerStartupIntegration(
  id: StartupIntegrationId,
  run: () => void | Promise<void>,
): void {
  integrations.set(id, run);
}

/** Run one integration from the diagnostic screen, or resolve if unavailable. */
export async function runStartupIntegration(id: StartupIntegrationId): Promise<void> {
  const run = integrations.get(id);
  if (!run) throw new Error(`Startup integration not registered: ${id}`);
  await run();
}
