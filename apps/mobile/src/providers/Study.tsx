import { useAppearance } from '@/theme/Appearance';
import Storage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { byId } from '@/features/practice/questions';

import { type Attempt, type Remote, combine, roundId } from '@/features/account/history';
type State = { saved: string[]; attempts: Attempt[]; tamil: boolean };
const initial: State = { saved: [], attempts: [], tamil: false };
const guestKey = 'onusbits.practice.v1';
const Context = createContext<
  | null
  | (State & {
      owner: string;
      switchProfile: (name: string) => Promise<void>;
      merge: (rows: Remote[]) => void;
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
const storageKey = (name: string) => (name ? guestKey + '.account.' + name : guestKey);
async function load(name: string): Promise<State> {
  const raw = await Storage.getItem(storageKey(name));
  if (!raw) return initial;
  const data: State = JSON.parse(raw);
  return { saved: [...data.saved], attempts: [...data.attempts], tamil: !!data.tamil };
}
export function StudyProvider({ children }: { children: ReactNode }) {
  const { colors } = useAppearance();
  const [owner, setOwner] = useState('');
  const [state, set] = useState(initial);
  const [ready, setReady] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    load('')
      .then((data) => {
        if (live) set(data);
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
  async function switchProfile(name: string) {
    let unavailable = false;
    const data = await load(name).catch(() => {
      unavailable = true;
      return initial;
    });
    setOwner(name);
    set(data);
    fail(unavailable);
  }
  useEffect(() => {
    if (ready && !failed)
      Storage.setItem(storageKey(owner), JSON.stringify(state)).catch(() => fail(true));
  }, [owner, ready, failed, state]);
  if (!ready) return null;
  return (
    <Context.Provider
      value={{
        ...state,
        // A question can be hidden and come back, so what was done with it is kept, and only not shown.
        saved: state.saved.filter((id) => byId.has(id)),
        attempts: state.attempts.filter((a) => byId.has(a.id)),
        owner,
        switchProfile,
        merge: (rows) =>
          set((s) => ({ ...s, attempts: combine(s.attempts, rows, (id) => byId.has(id)) })),
        toggle: (id) =>
          set((s) => ({
            ...s,
            saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved],
          })),
        finish: (id, confident) => {
          const time = Date.now();
          const attempt = { id, time, confident, roundId: roundId(time) };
          set((s) => ({ ...s, attempts: [attempt, ...s.attempts].slice(0, 3000) }));
        },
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
