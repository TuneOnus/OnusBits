// A course is private, so unlike the starter questions it is not in seed/. It is written by
// apps/web/scripts/handbook.mjs, and the owner keeps it somewhere only they can reach.
import { sql } from '../db';
import { jsonText } from '../json';

/** Puts a course in the pages table, replacing the pages it had. */
export async function saveCourse(file: string) {
  const { pages, ...course } = JSON.parse(file) as { pages?: Record<string, unknown> } & Record<string, unknown>;
  if (!pages || !Array.isArray(course.stages)) throw new Error('That is not a course file.');
  // The list goes last, so that the website never lists a lesson that isn't saved yet.
  const all: [string, unknown][] = [...Object.entries(pages).map(([id, page]): [string, unknown] => [`course-${id}`, page]), ['course', course]];
  for (const [name, body] of all) {
    await sql`INSERT INTO pages (name, body) VALUES (${name}, ${jsonText(body)}::jsonb)
      ON CONFLICT (name) DO UPDATE SET body = EXCLUDED.body, version = pages.version + 1, updated_at = now()`;
  }
  console.log(`course: ${all.length} pages saved`);
}

/** Fetches the course from COURSE_URL, with COURSE_TOKEN when that address needs one, such as a file in a
 * private GitHub repository. Without COURSE_URL there is nothing to do. */
export async function loadCourse() {
  const url = process.env.COURSE_URL?.trim();
  if (!url) return;
  const token = process.env.COURSE_TOKEN?.trim();
  if (token && !url.startsWith('https://')) throw new Error('COURSE_URL must start with https:// when there is a token.');
  const res = await fetch(url, {
    headers: { accept: 'application/vnd.github.raw+json', ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`The course was not fetched (${res.status}). Check COURSE_URL and COURSE_TOKEN.`);
  await saveCourse(await res.text());
}
