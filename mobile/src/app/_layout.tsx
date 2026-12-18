import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { C, getMode, loadMode, onMode } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold });
  // Light / Dark (Profile): re-render from the root (screens also re-render through useStore) so C.x and themed() styles follow.
  const [mode, setM] = useState(getMode());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const off = onMode(() => setM(getMode()));
    loadMode().finally(() => setReady(true));
    return off;
  }, []);
  if ((!loaded && !error) || !ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
    </SafeAreaProvider>
  );
}
