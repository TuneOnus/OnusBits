// Runs every SQL file in migrations/ in name order. All files are safe to run again.
// Each file is one transaction: after a failure, fix the cause and run it again.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { sql } from '../db';
import { runByHand } from './run';

export async function migrateDb() {
  const dir = path.join(__dirname, '..', '..', 'migrations');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const text = readFileSync(path.join(dir, file), 'utf8').split('\n').filter((line) => !line.trim().startsWith('--')).join('\n');
    const statements = text.split(/;\s*(?:\n|$)/).map((s) => s.trim()).filter(Boolean);
    await sql.transaction(statements.map((s) => sql.query(s)));
    console.log(`Applied ${file}`);
  }
}

if (require.main === module) runByHand(migrateDb);
