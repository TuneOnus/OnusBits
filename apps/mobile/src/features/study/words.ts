import seed from '../../../../../services/api/seed/pages/learn.json';
import { type Learn, readLearn } from './guide';

// What the app came with, until a download replaces it (download.ts), before any screen reads it.
export let learn: Learn = readLearn(seed)!;
export function setLearn(next: Learn) {
  learn = next;
}
