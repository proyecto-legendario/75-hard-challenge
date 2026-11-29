import { Redirect } from 'expo-router';

import { useAppStore } from '@/state/appStore';

export default function Index() {
  const onboarded = useAppStore((s) => s.settings.onboardingComplete);
  return <Redirect href={onboarded ? '/today' : '/onboarding'} />;
}
