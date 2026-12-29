import { config } from '../config';
import { sql } from '../db';
import { migrateDb } from './migrate';
import { loadCourse } from './saveCourse';
import { seedDb } from './seed';

// Each environment has exactly one database name.
const DATABASES = new Map([['production', 'onusbits'], ['staging', 'onusbits_staging']]);

/** Creates the tables and adds the starter questions. Safe to run again. Refuses any database but the one of
 * this environment, so staging never touches production, production never touches staging, and neither
 * touches another product's. */
export async function setupDb() {
  if (!config.databaseUrl) throw new Error('DATABASE_URL is missing.');
  const expected = DATABASES.get(config.databaseEnv);
  if (!expected) throw new Error(`DATABASE_ENV is '${config.databaseEnv}'. Use 'production' or 'staging'. Nothing was changed.`);
  const name = (await sql`SELECT current_database() AS name`)[0]?.name;
  if (name !== expected) throw new Error(`DATABASE_URL points at the database '${name}', not '${expected}' (DATABASE_ENV is '${config.databaseEnv}'). Nothing was changed.`);
  await migrateDb();
  await seedDb();
  await loadCourse();
}

if (require.main === module) setupDb().catch((e) => {
  console.error('Failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
