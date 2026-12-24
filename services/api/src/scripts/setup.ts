import { config } from '../config';
import { sql } from '../db';
import { migrateDb } from './migrate';
import { seedDb } from './seed';

/** Creates the tables and adds the starter questions. Safe to run again. Refuses any database that isn't
 * called `onusbits`, so another product's is never touched. */
export async function setupDb() {
  if (!config.databaseUrl) throw new Error('DATABASE_URL is missing.');
  const name = (await sql`SELECT current_database() AS name`)[0]?.name;
  if (name !== 'onusbits') throw new Error(`DATABASE_URL points at the database '${name}', not 'onusbits'. Nothing was changed.`);
  await migrateDb();
  await seedDb();
}

if (require.main === module) setupDb().catch((e) => {
  console.error('Failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
