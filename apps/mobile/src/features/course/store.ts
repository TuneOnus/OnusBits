import Storage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { accountEnabled, webRequest } from '@/features/account/client';
import { type Course, type Page, readCourse, readPage } from './course';

/** Courses come from the website, so a build without one has none to show. */
export const coursesEnabled = accountEnabled;

const courseKey = 'onusbits.course.v1';
const listKey = 'onusbits.lessons.v1';
const lessonKey = (id: string) => 'onusbits.lesson.v1.' + id;
const KEEP = 80; // lessons kept for reading offline, the ones opened last

async function kept<T>(key: string, read: (given: unknown) => T | null) {
  try {
    const raw = await Storage.getItem(key);
    return raw ? read(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
async function keepLesson(id: string, page: Page) {
  const all = (await kept(listKey, (v) => (Array.isArray(v) ? (v as string[]) : null))) ?? [];
  const next = [id, ...all.filter((x) => x !== id)];
  await Storage.setItem(lessonKey(id), JSON.stringify(page));
  await Storage.setItem(listKey, JSON.stringify(next.slice(0, KEEP)));
  for (const old of next.slice(KEEP)) await Storage.removeItem(lessonKey(old));
}

/** Shows the copy on this device at once, then the newer one. */
function useCopy<T>(
  key: string,
  path: 'courses' | `courses/${string}`,
  read: (given: unknown) => T | null,
  keep: (value: T) => Promise<unknown>,
) {
  const [value, set] = useState<T | null>(null);
  const [failed, fail] = useState(false);
  const [round, again] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
      const copy = await kept(key, read);
      if (live && copy) set(copy);
      try {
        const fresh = read(await webRequest<unknown>(path));
        if (!fresh) throw Error('Unreadable');
        keep(fresh).catch(() => {}); // no room on the device: it still shows
        if (live) set(fresh);
      } catch {
        if (live) fail(!copy);
      }
    })();
    return () => {
      live = false;
    };
  }, [key, path, read, keep, round]);
  const retry = useCallback(() => {
    fail(false);
    again((n) => n + 1);
  }, []);
  return { value, failed, retry };
}

const keepCourse = (course: Course) => Storage.setItem(courseKey, JSON.stringify(course));
export const useCourse = () => useCopy(courseKey, 'courses', readCourse, keepCourse);
export function useLesson(id: string) {
  const keep = useCallback((page: Page) => keepLesson(id, page), [id]);
  return useCopy(lessonKey(id), `courses/${encodeURIComponent(id)}`, readPage, keep);
}
