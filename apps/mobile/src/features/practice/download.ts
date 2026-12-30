import Storage from '@react-native-async-storage/async-storage';
import { accountEnabled, webRequest } from '@/features/account/client';
import { readLearn } from '@/features/study/guide';
import { setLearn } from '@/features/study/words';
import { readLibrary } from './library';
import { setLibrary } from './questions';

const libraryKey = 'onusbits.library.v1';
const learnKey = 'onusbits.learn.v1';

async function open<T>(key: string, read: (given: unknown) => T | null, place: (value: T) => void) {
  try {
    const raw = await Storage.getItem(key);
    const value = raw && read(JSON.parse(raw));
    if (value) place(value);
  } catch {
    // The app came with words of its own.
  }
}

/** Puts the last downloaded questions and study guide in place, then looks for newer ones for the next time the app opens. */
export async function openLibrary() {
  await Promise.all([open(libraryKey, readLibrary, setLibrary), open(learnKey, readLearn, setLearn)]);
  if (accountEnabled) void refresh();
}

async function refresh() {
  try {
    const { questions } = await webRequest<{ questions: unknown }>('questions');
    if (readLibrary(questions)) await Storage.setItem(libraryKey, JSON.stringify(questions));
  } catch {
    // Offline, or a website without the API: the questions here stay.
  }
  try {
    const words = readLearn(await webRequest<unknown>('learn'));
    if (words) await Storage.setItem(learnKey, JSON.stringify(words));
  } catch {
    // The same.
  }
}
