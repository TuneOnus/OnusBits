// Puts a course into the database, where the website reads it. The file is written by
// apps/web/scripts/handbook.mjs and is not in the repository. Run again to replace it.
//   npm run course -- <course.json>
import { readFileSync } from 'node:fs';
import { sql } from '../db';
import { jsonText } from '../json';
import { setupDb } from './setup';

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Use: npm run course -- <course.json>');
  const { pages, ...course } = JSON.parse(readFileSync(file, 'utf8')) as { pages: Record<string, unknown> } & Record<string, unknown>;
  await setupDb(); // refuses any database but this environment's own
  const all: [string, unknown][] = [['course', course], ...Object.entries(pages).map(([id, page]): [string, unknown] => [`course-${id}`, page])];
  for (const [name, body] of all) {
    await sql`INSERT INTO pages (name, body) VALUES (${name}, ${jsonText(body)}::jsonb)
      ON CONFLICT (name) DO UPDATE SET body = EXCLUDED.body, version = pages.version + 1, updated_at = now()`;
  }
  console.log(`${all.length} pages saved`);
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
