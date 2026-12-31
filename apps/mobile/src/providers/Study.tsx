import { useAppearance } from '@/theme/Appearance';
import Storage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { byId } from '@/features/practice/questions';
import { accountEnabled } from '@/features/account/client';
import { type Attempt, type Remote, adopt, combine, roundId } from '@/features/account/history';
type State = {
  saved: string[];
  attempts: Attempt[];
  tamil: boolean;
  /** Lessons finished, and the one opened last. */
  lessons: string[];
  reading: string;
  /** What is ticked in "Before you start", and the level path chosen last. */
  before: string[];
  path: string;
};
const initial: State = {
  saved: [],
  attempts: [],
  tamil: false,
  lessons: [],
  reading: '',
  before: [],
  path: '',
};
const guestKey = 'onusbits.practice.v1';
const ownerKey = 'onusbits.owner.v1';
const Context = createContext<
  | null
  | (State & {
      owner: string;
      switchProfile: (name: string) => Promise<void>;
      forget: (name: string) => Promise<void>;
      guestRounds: () => Promise<number>;
      addGuest: () => Promise<void>;
      /** Ignored when `name` is no longer the one signed in. */
      merge: (rows: Remote[], name: string) => void;
      toggle: (id: string) => void;
      finish: (id: string, confident: boolean) => void;
      language: () => void;
      read: (lesson: string) => void;
      learned: (lesson: string, done: boolean) => void;
      tick: (title: string) => void;
      follow: (path: string) => void;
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
  // An older version of the app saved less.
  const data: Partial<State> = JSON.parse(raw);
  return {
    saved: [...(data.saved ?? [])],
    attempts: [...(data.attempts ?? [])],
    tamil: !!data.tamil,
    lessons: [...(data.lessons ?? [])],
    reading: data.reading ?? '',
    before: [...(data.before ?? [])],
    path: data.path ?? '',
  };
}
export function StudyProvider({ children }: { children: ReactNode }) {
  const { colors } = useAppearance();
  const [owner, setOwner] = useState('');
  const [state, set] = useState(initial);
  const [ready, setReady] = useState(false);
  const [failed, fail] = useState(false);
  const who = useRef('');
  useEffect(() => {
    let live = true;
    // The person stays signed in between starts. The server still decides what their session may do.
    (async () => {
      const name = accountEnabled ? ((await Storage.getItem(ownerKey)) ?? '') : '';
      const data = await load(name);
      if (!live) return;
      who.current = name;
      setOwner(name);
      set(data);
    })()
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
    who.current = name;
    setOwner(name);
    set(data);
    fail(unavailable);
    await (name ? Storage.setItem(ownerKey, name) : Storage.removeItem(ownerKey)).catch(() => {});
  }
  async function addGuest() {
    const name = who.current;
    const guest = await load('');
    if (!name || who.current !== name) return;
    const both = (a: string[], b: string[]) => [...new Set([...a, ...b])];
    const next = (s: State): State => ({
      ...s,
      attempts: adopt(s.attempts, guest.attempts),
      saved: both(s.saved, guest.saved),
      lessons: both(s.lessons, guest.lessons),
      before: both(s.before, guest.before),
    });
    // In the account's copy first, so that nothing is lost if the app closes in between.
    await Storage.setItem(storageKey(name), JSON.stringify(next(state)));
    set(next);
    await Storage.setItem(guestKey, JSON.stringify({ ...initial, tamil: guest.tamil }));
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
        forget: async (name) => {
          await switchProfile('');
          await Storage.removeItem(storageKey(name));
        },
        guestRounds: async () => (await load('')).attempts.length,
        addGuest,
        merge: (rows, name) => {
          if (who.current === name)
            set((s) => ({ ...s, attempts: combine(s.attempts, rows, (id) => byId.has(id)) }));
        },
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
        read: (lesson) => set((s) => (s.reading === lesson ? s : { ...s, reading: lesson })),
        learned: (lesson, done) =>
          set((s) => ({
            ...s,
            lessons: [...s.lessons.filter((x) => x !== lesson), ...(done ? [lesson] : [])],
          })),
        tick: (title) =>
          set((s) => ({
            ...s,
            before: s.before.includes(title)
              ? s.before.filter((x) => x !== title)
              : [...s.before, title],
          })),
        follow: (path) => set((s) => ({ ...s, path })),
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
