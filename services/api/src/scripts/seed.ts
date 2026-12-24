// Puts the starter questions in seed/ into the database, published. A question that is already
// there is left as it is, so running this again never undoes an edit.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { sql } from '../db';
import { runByHand } from './run';

export async function seedDb() {
  const dir = path.join(__dirname, '..', '..', 'seed');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const kind = path.basename(file, '.json');
    const added = await sql`INSERT INTO questions (kind, slug, title, about, level, minutes, grouping, position, status, body)
      SELECT ${kind}, q->>'id', q->>'title', q->>'about', q->>'level', (q->>'minutes')::int, q->>'group', n, 'published',
        q - '{id,title,about,level,minutes,group}'::text[]
      FROM jsonb_array_elements(${readFileSync(path.join(dir, file), 'utf8')}::jsonb) WITH ORDINALITY AS t(q, n)
      ON CONFLICT DO NOTHING RETURNING slug`;
    console.log(`${kind}: ${added.length} added`);
  }
}

if (require.main === module) runByHand(seedDb);
