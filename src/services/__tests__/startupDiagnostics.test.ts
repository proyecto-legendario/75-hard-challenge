import { registerStartupIntegration, runStartupIntegration } from '../startupDiagnostics';

describe('startup diagnostics registry', () => {
  it('runs a registered integration on demand', async () => {
    const run = jest.fn();
    registerStartupIntegration('siri', run);

    await runStartupIntegration('siri');

    expect(run).toHaveBeenCalledTimes(1);
  });

  it('fails when the requested integration was not registered', async () => {
    await expect(runStartupIntegration('widget')).rejects.toThrow(
      'Startup integration not registered: widget',
    );
  });
});
