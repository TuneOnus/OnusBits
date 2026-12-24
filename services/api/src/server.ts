import { createApp } from './app';
import { config } from './config';

// Migrations stay an explicit step (npm run db:migrate). Nothing is created at startup.
createApp().listen(config.port, () => console.log(`OnusBits API is running on port ${config.port}`));
