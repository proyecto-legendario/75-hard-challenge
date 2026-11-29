import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { buildTheme, DEFAULT_PRESET, type ThemePresetId } from './presets';
import type { Theme } from './tokens';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

const ThemeContext = createContext<Theme>(buildTheme(DEFAULT_PRESET, false));

export function ThemeProvider({
  presetId,
  scheme,
  children,
}: {
  presetId: ThemePresetId;
  scheme: ColorSchemePreference;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const isDark = scheme === 'system' ? system === 'dark' : scheme === 'dark';
  const theme = useMemo(() => buildTheme(presetId, isDark), [presetId, isDark]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
