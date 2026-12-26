import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL ?? '',
  // Which database this server may set up: 'production' (also when unset) or 'staging'. See scripts/setup.ts.
  databaseEnv: process.env.DATABASE_ENV || 'production',
  // Shared with the OnusBits web server only. It proves that a forwarded visitor address is real.
  webSecret: process.env.WEB_SECRET ?? '',
  // TuneOnus core, where staff sign in, and the admin's address. Public addresses, not secrets.
  // A staging server must be told its core: without one nobody gets in, instead of the live core being asked.
  coreApiUrl: (process.env.CORE_API_URL || (process.env.DATABASE_ENV === 'staging' ? '' : 'https://api.tuneonus.com')).replace(/\/+$/, ''),
  adminOrigins: (process.env.ADMIN_ORIGINS || (process.env.NODE_ENV === 'production'
    ? 'https://admin.tuneonus.com'
    : 'https://admin.tuneonus.com,http://localhost:3001')).split(',').map((o) => o.trim()).filter(Boolean),
  // Render sits behind one proxy, so set TRUST_PROXY=1 there to get the real client IP.
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
};
