import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme, Text, View } from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import { modes, palette, type Mode } from './palette';

const key = 'onusbits.appearance.v1';
const Context = createContext<{
  mode: Mode;
  choose: (next: Mode) => void;
  colors: ReturnType<typeof palette>;
} | null>(null);
export function useAppearance() {
  const value = useContext(Context);
  if (!value) throw Error('Missing appearance provider');
  return value;
}
export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [failed, setFailed] = useState(false);
  const system = useColorScheme();
  useEffect(() => {
    let live = true;
    Storage.getItem(key)
      .then((value) => {
        if (live) setMode(modes.find((item) => item === value) ?? 'System');
      })
      .catch(() => {
        if (live) {
          setMode('System');
          setFailed(true);
        }
      });
    return () => {
      live = false;
    };
  }, []);
  if (!mode) return null;
  const colors = palette(mode, system === 'dark');
  function choose(next: Mode) {
    setMode(next);
    Storage.setItem(key, next)
      .then(() => setFailed(false))
      .catch(() => setFailed(true));
  }
  return (
    <Context.Provider value={{ mode, choose, colors }}>
      {failed && (
        <View style={{ paddingTop: 46, backgroundColor: colors.paper }}>
          <Text style={{ color: colors.ink }}>Theme preference unavailable on this device.</Text>
        </View>
      )}
      {children}
    </Context.Provider>
  );
}
