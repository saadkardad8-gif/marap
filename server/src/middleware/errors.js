import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      fields: Object.fromEntries(err.issues.map((i) => [i.path.join('.') || 'body', i.message])),
    });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: 'Validation failed', fields: Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message])) });
  }
  if (err instanceof mongoose.Error.CastError) return res.status(400).json({ error: `Invalid ${err.path}` });
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return res.status(409).json({ error: `This ${field} is already taken`, fields: { [field]: 'Already taken' } });
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && env.isProd ? 'Something went wrong' : err.message, ...(err.details ? { details: err.details } : {}) });
}
