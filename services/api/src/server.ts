import { createApp } from './app';
import { config } from './config';
import { installOnusBuy } from './purchase/onusbuy';
import { setupDb } from './scripts/setup';

// The database is touched at startup only when the owner asks for it in Render (SETUP_DATABASE=yes),
// because the free plan has no terminal. Otherwise: npm run db:setup.
async function start() {
  if (process.env.SETUP_DATABASE === 'yes') await setupDb();
  installOnusBuy();
  createApp().listen(config.port, () => console.log(`OnusBits API is running on port ${config.port}`));
}
start().catch((e) => {
  console.error('Not started:', e instanceof Error ? e.message : e);
  process.exit(1);
});
