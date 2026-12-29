// Puts a course file into the database, where the website reads it. Run again to replace it.
//   npm run course -- <course.json>
// On Render, which has no terminal, set COURSE_URL instead (see README.md).
import { readFileSync } from 'node:fs';
import { saveCourse } from './saveCourse';
import { setupDb } from './setup';

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Use: npm run course -- <course.json>');
  await setupDb(); // refuses any database but this environment's own
  await saveCourse(readFileSync(file, 'utf8'));
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
