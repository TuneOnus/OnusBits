// Puts the starter questions in seed/ into the database, published, and the words of the pages in seed/pages/.
// What is already there is left as it is, so running this again never undoes an edit. One thing is added to it:
// the Tamil of a hint that has none and still has the starter's English.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { sql } from '../db';

export async function seedDb() {
  const dir = path.join(__dirname, '..', '..', 'seed');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const kind = path.basename(file, '.json');
    const added = await sql`INSERT INTO questions (kind, slug, title, about, level, minutes, grouping, position, status, released, body)
      SELECT ${kind}, q->>'id', q->>'title', q->>'about', q->>'level', (q->>'minutes')::int, q->>'group', n, 'published', true,
        q - '{id,title,about,level,minutes,group}'::text[]
      FROM jsonb_array_elements(${readFileSync(path.join(dir, file), 'utf8')}::jsonb) WITH ORDINALITY AS t(q, n)
      ON CONFLICT DO NOTHING RETURNING slug`;
    // The starters were in the app before this was noted: they can be hidden, never deleted.
    await sql`UPDATE questions SET released = true WHERE kind = ${kind} AND NOT released
      AND slug IN (SELECT q->>'id' FROM jsonb_array_elements(${readFileSync(path.join(dir, file), 'utf8')}::jsonb) q)`;
    console.log(`${kind}: ${added.length} added`);
  }
  await addTamil(readFileSync(path.join(dir, 'low-level-design.json'), 'utf8'), readFileSync(path.join(dir, 'system-design.json'), 'utf8'));
  await addApproaches(readFileSync(path.join(dir, 'coding.json'), 'utf8'));
  for (const name of ['home', 'learn', 'site']) {
    await sql`INSERT INTO pages (name, body) VALUES (${name}, ${readFileSync(path.join(dir, 'pages', `${name}.json`), 'utf8')}::jsonb) ON CONFLICT DO NOTHING`;
  }
}

// So did the ways to solve an exercise. One that staff gave a solution of their own is left alone.
async function addApproaches(coding: string) {
  await sql`UPDATE questions q SET body = q.body || jsonb_build_object('approaches', s->'approaches'), version = version + 1, updated_at = now()
    FROM jsonb_array_elements(${coding}::jsonb) s
    WHERE q.kind = 'coding' AND q.slug = s->>'id' AND q.body->'approaches' IS NULL AND s->'approaches' IS NOT NULL AND q.body->'solution' = s->'solution'`;
}

// The Tamil hints came after the first questions were in the database.
async function addTamil(classes: string, designs: string) {
  await sql`UPDATE questions q SET body = q.body || jsonb_build_object('hintsTa', s->'hintsTa'), version = version + 1, updated_at = now()
    FROM jsonb_array_elements(${classes}::jsonb) s
    WHERE q.kind = 'low-level-design' AND q.slug = s->>'id' AND q.body->'hintsTa' IS NULL AND q.body->'hints' = s->'hints'`;
  await sql`UPDATE questions q SET version = version + 1, updated_at = now(), body = jsonb_set(q.body, '{checks}', (
      SELECT jsonb_agg(CASE WHEN c->'ta' IS NULL AND ta IS NOT NULL THEN c || jsonb_build_object('ta', ta) ELSE c END ORDER BY n)
      FROM jsonb_array_elements(q.body->'checks') WITH ORDINALITY AS had(c, n)
      LEFT JOIN LATERAL (SELECT x->'ta' AS ta FROM jsonb_array_elements(s->'checks') x WHERE x->'say' = c->'say' LIMIT 1) starter ON true))
    FROM jsonb_array_elements(${designs}::jsonb) s
    WHERE q.kind = 'system-design' AND q.slug = s->>'id' AND EXISTS (
      SELECT 1 FROM jsonb_array_elements(q.body->'checks') c JOIN jsonb_array_elements(s->'checks') x ON x->'say' = c->'say' WHERE c->'ta' IS NULL)`;
}
