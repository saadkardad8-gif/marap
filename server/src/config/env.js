import 'dotenv/config';

const required = (key, fallback) => {
  const v = process.env[key] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Missing environment variable ${key}`);
  return v;
};

export const env = {
  // API_PORT wins locally; PORT is what most hosts (Render, Railway, Heroku) inject in production.
  port: Number(process.env.API_PORT || (process.env.NODE_ENV === 'production' && process.env.PORT) || 4100),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: (process.env.CLIENT_ORIGIN || 'http://localhost:5180').split(','),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@marap.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin#2026',
};
env.isProd = env.nodeEnv === 'production';
if (env.isProd && env.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters in production');
if (env.isProd && !env.mongoUri) throw new Error('MONGODB_URI is required in production (the embedded database is for local development only)');
if (env.isProd && env.adminPassword === 'Admin#2026') throw new Error('Set a private ADMIN_PASSWORD in production');
