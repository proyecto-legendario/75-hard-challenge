import { clampDayEnd } from '@/engine/dayKey';
import type { Locale } from '@/i18n';
import { DEFAULT_PRESET, isThemePresetId, type ThemePresetId } from '@/theme/presets';
import type { ColorSchemePreference } from '@/theme/ThemeProvider';

/** User preferences, persisted as JSON values in the settings table. */
export interface Settings {
  /** null follows the device language. */
  locale: Locale | null;
  themePreset: ThemePresetId;
  colorScheme: ColorSchemePreference;
  /** Minutes from midnight at which the user's day ends (D11). */
  dayEndMinutes: number;
  onboardingComplete: boolean;
  healthEnabled: boolean;
  hapticsEnabled: boolean;
  /** Highest logical day observed; detects the device clock moving back. */
  lastSeenDayKey: string | null;
  /** Dev builds only: shifts the app clock for testing. Ignored in production. */
  devTimeOffsetMs: number;
  /** Monthly reminder to back up all data (plan 029). */
  backupReminderEnabled: boolean;
  /** When a backup was last shared (epoch ms), or null before the first. */
  lastBackupAt: number | null;
}

export const DEFAULT_SETTINGS: Settings = {
  locale: null,
  themePreset: DEFAULT_PRESET,
  colorScheme: 'system',
  dayEndMinutes: 0,
  onboardingComplete: false,
  healthEnabled: false,
  hapticsEnabled: true,
  lastSeenDayKey: null,
  devTimeOffsetMs: 0,
  backupReminderEnabled: true,
  lastBackupAt: null,
};

/** Merges stored values over defaults, discarding anything malformed. */
export function parseSettings(raw: Record<string, unknown>): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS };
  if (raw.locale === 'en' || raw.locale === 'es' || raw.locale === null) s.locale = raw.locale;
  if (isThemePresetId(raw.themePreset)) s.themePreset = raw.themePreset;
  if (raw.colorScheme === 'system' || raw.colorScheme === 'light' || raw.colorScheme === 'dark') {
    s.colorScheme = raw.colorScheme;
  }
  if (typeof raw.dayEndMinutes === 'number') s.dayEndMinutes = clampDayEnd(raw.dayEndMinutes);
  if (typeof raw.onboardingComplete === 'boolean') s.onboardingComplete = raw.onboardingComplete;
  if (typeof raw.healthEnabled === 'boolean') s.healthEnabled = raw.healthEnabled;
  if (typeof raw.hapticsEnabled === 'boolean') s.hapticsEnabled = raw.hapticsEnabled;
  if (typeof raw.lastSeenDayKey === 'string') s.lastSeenDayKey = raw.lastSeenDayKey;
  if (typeof raw.devTimeOffsetMs === 'number' && Number.isFinite(raw.devTimeOffsetMs)) {
    s.devTimeOffsetMs = raw.devTimeOffsetMs;
  }
  if (typeof raw.backupReminderEnabled === 'boolean') {
    s.backupReminderEnabled = raw.backupReminderEnabled;
  }
  if (
    typeof raw.lastBackupAt === 'number' &&
    Number.isSafeInteger(raw.lastBackupAt) &&
    raw.lastBackupAt > 0
  ) {
    s.lastBackupAt = raw.lastBackupAt;
  }
  return s;
}
