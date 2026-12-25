import { Stack, DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { StudyProvider } from '@/providers/Study';
import { AppearanceProvider, useAppearance } from '@/theme/Appearance';
export default function Layout() {
  const [ready, error] = useFonts({ Bold: Outfit_700Bold, Regular: Outfit_400Regular });
  if (!ready && !error) return null;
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
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper } }} />
      </StudyProvider>
    </ThemeProvider>
  );
}
