import * as Haptics from 'expo-haptics';

let enabled = true;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

/** Task checked off. */
export function hapticSuccess(): void {
  if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Small state changes: counter steps, toggles, selections. */
export function hapticTap(): void {
  if (enabled) Haptics.selectionAsync().catch(() => {});
}

/** Whole day completed. */
export function hapticCelebrate(): void {
  if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
}

export function hapticWarning(): void {
  if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}
