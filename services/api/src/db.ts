import { neon } from '@neondatabase/serverless';
import { config } from './config';

if (!config.databaseUrl) console.error('Warning: DATABASE_URL environment variable is missing.');

// OnusBits's own database, never another product's.
export const sql = neon(config.databaseUrl || 'postgresql://missing:missing@localhost/missing');
