import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkPalette, lightPalette, Palette } from '../theme';

export type ThemeMode = 'system' | 'light' | 'dark';

type ThemeState = { colors: Palette; mode: ThemeMode; setMode: (m: ThemeMode) => void; ready: boolean };

// A display preference only — safe for AsyncStorage (no personal or secret data).
const KEY = 'aigma.theme.v1';
const Ctx = createContext<ThemeState | null>(null);
const isMode = (v: unknown): v is ThemeMode => v === 'system' || v === 'light' || v === 'dark';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(v => { if (isMode(v)) setModeState(v); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  }, []);

  const scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const value = useMemo<ThemeState>(() => ({ colors: scheme === 'dark' ? darkPalette : lightPalette, mode, setMode, ready }), [scheme, mode, setMode, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}

/**
 * Theme-aware StyleSheet. Styles are built once per palette and cached.
 *   const useStyles = createStyles(c => ({ box: { backgroundColor: c.surface } }));
 *   const s = useStyles();
 */
export function createStyles<T extends StyleSheet.NamedStyles<T>>(factory: (c: Palette) => T): () => T {
  const cache = new Map<Palette, T>();
  return function useStyles() {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) { styles = StyleSheet.create(factory(colors)); cache.set(colors, styles); }
    return styles;
  };
}
