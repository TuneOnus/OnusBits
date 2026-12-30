import { Stack, DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { openLibrary } from '@/features/practice/download';
import { AutoSync } from '@/features/account/sync';
import { StudyProvider } from '@/providers/Study';
import { AppearanceProvider, useAppearance } from '@/theme/Appearance';
// A screen that fails shows what happened and a way to try again, not a closed app.
export { ErrorBoundary } from 'expo-router';
export default function Layout() {
  const [ready, error] = useFonts({ Bold: Outfit_700Bold, Regular: Outfit_400Regular });
  const [open, setOpen] = useState(false);
  // The questions are in place before any screen reads them, and stay the same until the app is opened again.
  useEffect(() => {
    openLibrary().finally(() => setOpen(true));
  }, []);
  if ((!ready && !error) || !open) return null;
  return (
    <AppearanceProvider>
      <Content />
    </AppearanceProvider>
  );
}
function Content() {
  const {
    colors: { paper, dark, surface, ink, line, accent },
  } = useAppearance();
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: paper,
          card: surface,
          text: ink,
          border: line,
          primary: accent,
        },
      }}
    >
      <StudyProvider>
        <AutoSync />
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper } }} />
      </StudyProvider>
    </ThemeProvider>
  );
}
