import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { ColorPalette, darkPalette, getTypography, lightPalette, ThemeMode } from './tokens';

const THEME_STORAGE_KEY = 'community_hero_theme_preference';
export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  preference: ThemePreference;
  mode: ThemeMode;
  colors: ColorPalette;
  typography: ReturnType<typeof getTypography>;
  isIndicScript: boolean;
  setPreference: (pref: ThemePreference) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const { i18n } = useTranslation();
  const [preference, setPreferenceState] = useState<ThemePreference>('light');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === 'light' || stored === 'dark' || stored === 'system')) {
          setPreferenceState(stored);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const mode: ThemeMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const isIndicScript = ['hi', 'mr', 'gu'].includes(i18n.language);

  const setPreference = useCallback(async (pref: ThemePreference) => {
    setPreferenceState(pref);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // Non-fatal persistence failure
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: ThemePreference = mode === 'dark' ? 'light' : 'dark';
    await setPreference(next);
  }, [mode, setPreference]);

  const value = useMemo<ThemeContextValue>(() => {
    return {
      preference,
      mode,
      colors: mode === 'dark' ? darkPalette : lightPalette,
      typography: getTypography(isIndicScript),
      isIndicScript,
      setPreference,
      toggleTheme,
    };
  }, [preference, mode, isIndicScript, setPreference, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
