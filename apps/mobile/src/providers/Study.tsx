import { useAppearance } from '@/theme/Appearance';
import Storage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { byId } from '@/features/practice/questions';

type Attempt = { id: string; time: number; confident: boolean };
type State = { saved: string[]; attempts: Attempt[]; tamil: boolean };
const initial: State = { saved: [], attempts: [], tamil: false };
const key = 'onusbits.practice.v1';
const Context = createContext<
  | null
  | (State & {
      toggle: (id: string) => void;
      finish: (id: string, confident: boolean) => void;
      language: () => void;
    })
>(null);
export function useStudy() {
  const value = useContext(Context);
  if (!value) throw Error('Missing study provider');
  return value;
}
export function StudyProvider({ children }: { children: ReactNode }) {
  const { colors } = useAppearance();
  const [state, set] = useState(initial);
  const [ready, setReady] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    Storage.getItem(key)
      .then((raw) => {
        if (!raw || !live) return;
        const data: State = JSON.parse(raw);
        set({
          saved: data.saved.filter((id) => byId.has(id)),
          attempts: data.attempts.filter((a) => byId.has(a.id)),
          tamil: !!data.tamil,
        });
      })
      .catch(() => {
        if (live) fail(true);
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (ready && !failed) Storage.setItem(key, JSON.stringify(state)).catch(() => fail(true));
  }, [ready, failed, state]);
  if (!ready) return null;
  return (
    <Context.Provider
      value={{
        ...state,
        toggle: (id) =>
          set((s) => ({
            ...s,
            saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved],
          })),
        finish: (id, confident) =>
          set((s) => ({ ...s, attempts: [{ id, time: Date.now(), confident }, ...s.attempts] })),
        language: () => set((s) => ({ ...s, tamil: !s.tamil })),
      }}
    >
      {failed && (
        <View style={{ paddingTop: 48, backgroundColor: colors.paper }}>
          <Text style={{ color: colors.ink }}>
            Storage unavailable. Changes last for this session only.
          </Text>
        </View>
      )}
      {children}
    </Context.Provider>
  );
}
