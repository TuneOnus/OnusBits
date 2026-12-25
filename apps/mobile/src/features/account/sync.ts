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
