import { config } from '../config';
import { sql } from '../db';

/** Runs a database script by hand. Refuses any database that isn't called `onusbits`, so another product's is never touched. */
export function runByHand(script: () => Promise<void>) {
  (async () => {
    if (!config.databaseUrl) throw new Error('DATABASE_URL is missing.');
    const name = (await sql`SELECT current_database() AS name`)[0]?.name;
    if (name !== 'onusbits') throw new Error(`DATABASE_URL points at the database '${name}', not 'onusbits'. Nothing was changed.`);
    await script();
  })().catch((e) => {
    console.error('Failed:', e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
