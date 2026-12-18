// Shared look with the web app (index.html): black main + red accents (dark by default) with a light mode, rounded bubbles.
// C is mutable: setMode() swaps its values and the tree re-renders (root layout + useStore), so inline C.x and themed() styles follow.
const DARK = {
  o: '#e11d2e',
  o2: '#ff4d5a',
  pk: '#a50d1c',
  bg: '#0a0a0a',
  pane: '#141414',
  ink: '#f5f5f5',
  mut: '#9a9a9a',
  line: '#262626',
  soft: '#2a1114',
  them: '#1e1e1e',
  dim: 'rgba(0,0,0,.6)', // sheet backdrop
  glass: 'rgba(20,20,20,.96)', // floating bars / pills
};
import AsyncStorage from '@react-native-async-storage/async-storage';
// Same values as web's light-dark() first arguments.
const LIGHT: typeof DARK = {
  ...DARK,
  bg: '#ffffff',
  pane: '#ffffff',
  ink: '#111111',
  mut: '#6b6b6b',
  line: '#ececec',
  soft: '#fde8ea',
  them: '#f2f2f2',
  dim: 'rgba(0,0,0,.35)',
  glass: 'rgba(255,255,255,.96)',
};
export type Mode = 'dark' | 'light';
export const C = { ...DARK };
let mode: Mode = 'dark';
let gen = 0;
const subs = new Set<() => void>();
export const getMode = () => mode;
export function setMode(m: Mode, save = true) {
  if (save) AsyncStorage.setItem(KEY, m).catch(() => {});
  if (m === mode) return;
  mode = m;
  gen++;
  Object.assign(C, m === 'light' ? LIGHT : DARK);
  subs.forEach((f) => f());
}
// Remembered like web's localStorage 'anon.theme': the root layout waits for this before the first paint,
// so login and every screen open in the saved mode (no dark flash for Light users).
const KEY = 'anon.theme';
export async function loadMode() {
  try {
    const m = await AsyncStorage.getItem(KEY);
    if (m === 'light' || m === 'dark') setMode(m, false);
  } catch {}
}
export function onMode(f: () => void) {
  subs.add(f);
  return () => void subs.delete(f);
}
// Module-level styles that follow the mode: const st = themed(() => StyleSheet.create({ ... C.ink ... })).
// Rebuilt lazily the first time a style is read after a switch.
export function themed<T extends object>(make: () => T): T {
  let at = -1;
  let cur = {} as T;
  return new Proxy({} as T, {
    get(_, k) {
      if (at !== gen) (cur = make()), (at = gen);
      return (cur as any)[k];
    },
  });
}
export const HUES = ['#ff5a1f', '#ff2e7e', '#ffb020', '#7c4dff', '#00b894', '#0984e3', '#e17055', '#d63384'];
export const R = 20; // card radius
export const MIN = 5; // anon unlocks at 5 members
// Figtree (Spotify-like), matching web. Use F[weight] as fontFamily instead of fontWeight.
export const F = { 400: 'Figtree_400Regular', 600: 'Figtree_600SemiBold', 700: 'Figtree_700Bold', 800: 'Figtree_800ExtraBold' } as const;
