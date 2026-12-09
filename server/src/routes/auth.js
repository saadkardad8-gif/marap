import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { validate, objectId } from '../middleware/validate.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts, try again in a few minutes' } });

const username = z.string().trim().min(3, 'At least 3 characters').max(24, 'At most 24 characters').regex(/^[A-Za-z0-9_.-]+$/, 'Letters, numbers, _ . - only');
const password = z.string().min(8, 'At least 8 characters').max(128).regex(/[A-Za-z]/, 'Must contain a letter').regex(/\d/, 'Must contain a number');

r.post('/register', limiter, validate({ body: z.object({ username, email: z.string().trim().email('Invalid email'), password, city: z.string().trim().max(40).optional().default('') }) }), async (req, res) => {
  const { username: name, email, password: pw, city } = req.body;
  const user = new User({ username: name, email, city });
  await user.setPassword(pw);
  await user.save();
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

r.post('/login', limiter, validate({ body: z.object({ email: z.string().trim().min(1, 'Required'), password: z.string().min(1, 'Required') }) }), async (req, res) => {
  const id = req.body.email.toLowerCase();
  const user = await User.findOne({ $or: [{ email: id }, { username: req.body.email }] }).select('+passwordHash');
  if (!user || !(await user.checkPassword(req.body.password))) throw new HttpError(401, 'Wrong email or password');
  if (user.banned) throw new HttpError(403, 'This account has been suspended');
  res.json({ token: signToken(user), user: user.toPublic() });
});

r.get('/me', requireAuth, (req, res) => res.json({ user: req.user.toPublic() }));

r.patch('/me', requireAuth, validate({ body: z.object({
  city: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(160).optional(),
  avatarHue: z.number().int().min(0).max(359).optional(),
  favoriteArtist: objectId.nullable().optional(),
}) }), async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

r.patch('/me/password', requireAuth, limiter, validate({ body: z.object({ currentPassword: z.string().min(1), newPassword: password }) }), async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.checkPassword(req.body.currentPassword))) throw new HttpError(400, 'Current password is incorrect', { field: 'currentPassword' });
  await user.setPassword(req.body.newPassword);
  await user.save();
  res.json({ ok: true });
});

export default r;
