import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useStudy } from '@/providers/Study';
import { byId } from '@/features/practice/questions';
import { request } from './client';
import { type Attempt, type Remote, entryFor, pending } from './history';

export async function sync(owner: string, local: Attempt[]) {
  const data = await request<{ username: string | null; entries: Remote[] }>('rounds');
  if (!owner || data.username !== owner || !Array.isArray(data.entries))
    throw Error('Your session changed. Sign in again before syncing.');
  const unsent = pending(local, data.entries);
  for (let i = 0; i < unsent.length; i += 200) {
    const rounds = unsent.slice(i, i + 200).map((a) => entryFor(a, byId.get(a.id)!.title));
    const response = await request<{ saved: number }>('rounds', { owner, rounds });
    if (response.saved !== rounds.length) throw Error('Sync incomplete. Please retry.');
  }
  return data.entries;
}

/** Shows nothing. Exchanges a signed-in person's rounds when the app opens or comes back, and after each one. */
export function AutoSync() {
  const { owner, attempts, merge } = useStudy();
  const run = useRef(() => {});
  const busy = useRef(false);
  useEffect(() => {
    run.current = () => {
      if (!owner || busy.current) return;
      busy.current = true;
      sync(owner, attempts)
        .then((rows) => merge(rows, owner))
        .catch(() => {}) // offline or signed out: tried again next time, and Account says why
        .finally(() => {
          busy.current = false;
        });
    };
  });
  const newest = attempts.find((a) => a.roundId)?.roundId;
  useEffect(() => {
    if (!owner) return;
    const timer = setTimeout(() => run.current(), 1500);
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') run.current();
    });
    return () => {
      clearTimeout(timer);
      app.remove();
    };
  }, [owner, newest]);
  return null;
}
