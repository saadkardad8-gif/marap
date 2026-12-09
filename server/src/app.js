import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import artistRoutes from './routes/artists.js';
import gameRoutes from './routes/games.js';
import communityRoutes from './routes/community.js';
import adminRoutes from './routes/admin.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: env.isProd ? undefined : false }));
  app.use(cors({ origin: env.clientOrigin, credentials: false }));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  if (!env.isProd) app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
  app.use('/api/auth', authRoutes);
  app.use('/api/artists', artistRoutes);
  app.use('/api', gameRoutes);
  app.use('/api', communityRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', notFoundHandler);

  // In production the API also serves the built React app.
  const dist = path.resolve('../client/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, { maxAge: '7d', index: false }));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
