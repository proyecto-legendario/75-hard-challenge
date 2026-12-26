import { router } from 'expo-router';

/** Widget and URL launches can open a form without a navigation history. */
export function closeModal() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
