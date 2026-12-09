import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

export const signToken = (user) => jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function resolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Session expired, please log in again');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  if (user.banned) throw new HttpError(403, 'This account has been suspended');
  return user;
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await resolveUser(req);
  } catch {
    req.user = null; // a bad token on a public route just means "guest"
  }
  next();
}

export async function requireAuth(req, _res, next) {
  req.user = await resolveUser(req);
  if (!req.user) throw new HttpError(401, 'Login required');
  next();
}

export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {});
  if (req.user.role !== 'admin') throw new HttpError(403, 'Admins only');
  next();
}
