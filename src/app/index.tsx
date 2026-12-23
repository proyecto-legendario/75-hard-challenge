import { Redirect } from 'expo-router';

import { STARTUP_DIAGNOSTICS_ENABLED } from '@/services/startupDiagnostics';
import { useAppStore } from '@/state/appStore';

export default function Index() {
  const onboarded = useAppStore((s) => s.settings.onboardingComplete);
  if (STARTUP_DIAGNOSTICS_ENABLED) return <Redirect href="/startup-diagnostics" />;
  return <Redirect href={onboarded ? '/today' : '/onboarding'} />;
}
