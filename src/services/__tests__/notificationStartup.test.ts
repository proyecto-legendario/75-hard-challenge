jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
}));

describe('notification startup', () => {
  const originalFlag = process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS;

  beforeEach(() => {
    jest.resetModules();
  });

  afterEach(() => {
    if (originalFlag === undefined) delete process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS;
    else process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS = originalFlag;
  });

  it('installs a handler once when ordinary startup calls the installer', () => {
    delete process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS;
    const { setNotificationHandler } = jest.requireMock('expo-notifications');
    const { installNotificationHandler } = jest.requireActual('../notifications');

    expect(setNotificationHandler).not.toHaveBeenCalled();
    installNotificationHandler();
    installNotificationHandler();
    expect(setNotificationHandler).toHaveBeenCalledTimes(1);
  });

  it('registers the handler without installing it until the diagnostic probe runs', async () => {
    process.env.EXPO_PUBLIC_STARTUP_DIAGNOSTICS = '1';
    const { setNotificationHandler } = jest.requireMock('expo-notifications');
    const { runStartupIntegration } = jest.requireActual('../startupDiagnostics');
    jest.requireActual('../notifications');

    expect(setNotificationHandler).not.toHaveBeenCalled();
    await runStartupIntegration('notifications');
    expect(setNotificationHandler).toHaveBeenCalledTimes(1);
  });
});
