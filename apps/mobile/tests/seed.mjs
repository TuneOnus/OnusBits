import { readdirSync, readFileSync } from 'node:fs';
// The starter questions, as the API lists them for phones.
const dir = new URL('../../../services/api/seed/', import.meta.url);
export const entries = readdirSync(dir)
  .filter((f) => f.endsWith('.json') && f !== 'resume.json')
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).map((q) => ({ ...q, kind: f.slice(0, -5) })));
