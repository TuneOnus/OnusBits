// Test only: the real SQL and the real Neon driver, against a throwaway PostgreSQL (PGlite) in memory.
import { PGlite, types, type QueryOptions } from '@electric-sql/pglite';
import { neonConfig } from '@neondatabase/serverless';
import { migrateDb } from '../scripts/migrate';
import { seedDb } from '../scripts/seed';

type Query = { query: string; params: unknown[] };

export async function openIsolatedDb() {
  const db = new PGlite();
  // Neon sends every value back as text, so its driver can parse it.
  const options: QueryOptions = {
    rowMode: 'array',
    parsers: Object.fromEntries(Object.keys(types.parsers).map((oid) => [oid, (text: string) => text])),
  };
  neonConfig.fetchEndpoint = 'http://isolated.invalid/sql';
  neonConfig.fetchFunction = async (_url: string, init: RequestInit) => {
    try {
      const body = JSON.parse(String(init.body)) as Query | { queries: Query[] };
      if (!('queries' in body)) return Response.json(await db.query(body.query, body.params, options));
      return Response.json({
        results: await db.transaction(async (tx) => {
          const rows = [];
          for (const q of body.queries) rows.push(await tx.query(q.query, q.params, options));
          return rows;
        }),
      });
    } catch (error) {
      const e = error as { message: string; code?: string };
      return Response.json({ message: e.message, code: e.code }, { status: 400 });
    }
  };
  await migrateDb();
  await seedDb();
  return db;
}
