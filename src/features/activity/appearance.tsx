import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';
export const darkPalette = {
  bg: '#0F1217', card: '#181D25', line: '#2A313C', text: '#F1F5F9', muted: '#A9B6C8',
  primary: '#93C5FD', accent: '#93C5FD', onAccent: '#102238', selected: '#1E2F47', selectedBorder: '#7DA8DB',
  done: '#14243A', doneBorder: '#4B78AA', tab: '#12161C', track: '#273140', purple: '#93C5FD', warning: '#FDBA74',
  primaryTrack: '#4B78AA',
};
export type Palette = typeof darkPalette;
export const lightPalette: Palette = {
  bg: '#F4F6FA', card: '#FFFFFF', line: '#E1E6EE', text: '#172033', muted: '#4B5B70',
  primary: '#1D4ED8', accent: '#1D4ED8', onAccent: '#FFFFFF', selected: '#E7EFFF', selectedBorder: '#476EA8',
  done: '#EBF2FF', doneBorder: '#9DB6E0', tab: '#FFFFFF', track: '#E3E9F2', purple: '#1D4ED8', warning: '#9A3412',
  primaryTrack: '#173B9E',
};
type Appearance = { mode: 'dark' | 'light'; palette: Palette; setMode: (mode: 'dark' | 'light') => void; error: boolean };
const Context = createContext<Appearance>({ mode: 'dark', palette: darkPalette, setMode: () => {}, error: false });
export function AppearanceProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => { let active = true; AsyncStorage.getItem('dayly.appearance').then(value => { if (active && (value === 'light' || value === 'dark')) setMode(value); }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setReady(true); }); return () => { active = false; }; }, []);
  useEffect(() => { if (!ready) return; writes.current = writes.current.then(async () => { try { await AsyncStorage.setItem('dayly.appearance',mode); setError(false); } catch { setError(true); } }); }, [mode,ready]);
  const value = useMemo(() => ({ mode, palette: mode === 'dark' ? darkPalette : lightPalette, setMode, error }), [mode,error]);
  return <Context.Provider value={value}>{ready ? children : null}</Context.Provider>;
}
export const useAppearance = () => useContext(Context);
export function useStyles<T>(factory: (palette: Palette) => T): T { const { palette } = useAppearance(); return useMemo(() => factory(palette), [factory,palette]); }
