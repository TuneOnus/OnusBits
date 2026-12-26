import Storage from '@react-native-async-storage/async-storage';
import { accountEnabled, webRequest } from '@/features/account/client';
import { readLibrary } from './library';
import { setLibrary } from './questions';

const key = 'onusbits.library.v1';

/** Puts the last downloaded questions in place, then looks for newer ones for the next time the app opens. */
export async function openLibrary() {
  try {
    const raw = await Storage.getItem(key);
    const library = raw && readLibrary(JSON.parse(raw));
    if (library) setLibrary(library);
  } catch {
    // The app came with questions of its own.
  }
  if (accountEnabled) void refresh();
}

async function refresh() {
  try {
    const { questions } = await webRequest<{ questions: unknown }>('questions');
    if (readLibrary(questions)) await Storage.setItem(key, JSON.stringify(questions));
  } catch {
    // Offline, or a website without the API: the questions here stay.
  }
}
