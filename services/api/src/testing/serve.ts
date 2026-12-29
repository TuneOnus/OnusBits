// Test only: the real API on a throwaway database in memory, for the web app's Workers check (npm run cf:check).
import type { AddressInfo } from 'node:net';
import { createApp } from '../app';
import { config } from '../config';
import { loadCourse } from '../scripts/saveCourse';
import { openIsolatedDb } from './isolatedDb';

async function serve() {
  config.webSecret = process.env.WEB_SECRET ?? '';
  await openIsolatedDb();
  await loadCourse(); // only when a test sets COURSE_URL
  const server = createApp().listen(0, '127.0.0.1', () => process.send?.((server.address() as AddressInfo).port));
}
void serve();
