import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../middleware/auth.js';
import { validate, objectId, i18n, i18nOptional } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { Artist } from '../models/Artist.js';
import { Game, GAME_TYPES, QUESTION_TYPES } from '../models/Game.js';
import { Question } from '../models/Question.js';
import { Challenge } from '../models/Challenge.js';
import { Post } from '../models/Post.js';
import { GameSession } from '../models/GameSession.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { regenerateQuestions } from '../services/questionGenerator.js';
import { levelFromXp } from '../utils/progression.js';

const r = Router();
r.use(requireAdmin);

const idParam = validate({ params: z.object({ id: objectId }) });
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const page = z.object({ q: z.string().trim().max(60).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
const found = (doc, what) => { if (!doc) throw notFound(what); return doc; };

// ---------- Dashboard ----------
r.get('/stats', async (_req, res) => {
  const since = new Date(Date.now() - 14 * 86400e3);
  const [users, admins, banned, artists, questions, inactiveQuestions, sessions, posts, reported, perDay, perGame, newUsers] = await Promise.all([
    User.countDocuments({ role: 'user' }), User.countDocuments({ role: 'admin' }), User.countDocuments({ banned: true }),
    Artist.estimatedDocumentCount(), Question.countDocuments({ active: true }), Question.countDocuments({ active: false }),
    GameSession.countDocuments({ status: 'finished' }), Post.countDocuments(), Post.countDocuments({ 'reports.0': { $exists: true }, status: 'visible' }),
    GameSession.aggregate([
      { $match: { status: 'finished', finishedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$finishedAt', timezone: 'Africa/Casablanca' } }, games: { $sum: 1 }, avgScore: { $avg: '$score' } } },
      { $sort: { _id: 1 } },
    ]),
    GameSession.aggregate([{ $match: { status: 'finished' } }, { $group: { _id: '$gameSlug', games: { $sum: 1 }, avgCorrect: { $avg: { $divide: ['$correctCount', { $max: [{ $size: '$answers' }, 1] }] } } } }, { $sort: { games: -1 } }]),
    User.find().sort({ createdAt: -1 }).limit(5).select('username email createdAt xp role').lean(),
  ]);
  res.json({ totals: { users, admins, banned, artists, questions, inactiveQuestions, sessions, posts, reported }, perDay, perGame, newUsers });
});

// ---------- Users ----------
r.get('/users', validate({ query: page.extend({ role: z.enum(['user', 'admin']).optional(), banned: z.enum(['true', 'false']).optional() }) }), async (req, res) => {
  const { q, page: p, limit, role, banned } = req.q;
  const filter = {};
  if (q) filter.$or = [{ username: { $regex: escape(q), $options: 'i' } }, { email: { $regex: escape(q), $options: 'i' } }];
  if (role) filter.role = role;
  if (banned) filter.banned = banned === 'true';
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit).lean(), User.countDocuments(filter)]);
  res.json({ items: items.map((u) => ({ ...u, level: levelFromXp(u.xp) })), total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});

r.patch('/users/:id', idParam, validate({ body: z.object({ role: z.enum(['user', 'admin']).optional(), banned: z.boolean().optional(), xp: z.number().int().min(0).max(10_000_000).optional() }) }), async (req, res) => {
  if (req.params.id === req.user._id.toString() && (req.body.role === 'user' || req.body.banned)) throw new HttpError(400, 'You cannot demote or ban yourself');
  const user = found(await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }), 'User');
  res.json({ item: user.toPublic() });
});

r.delete('/users/:id', idParam, async (req, res) => {
  if (req.params.id === req.user._id.toString()) throw new HttpError(400, 'You cannot delete your own account here');
  found(await User.findByIdAndDelete(req.params.id), 'User');
  await Promise.all([Post.deleteMany({ user: req.params.id }), GameSession.deleteMany({ user: req.params.id })]);
  res.status(204).end();
});

// ---------- Artists ----------
const artistBody = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes').max(80),
  city: z.string().trim().max(60).default(''),
  styles: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  generation: z.enum(['pioneer', 'golden', 'new-wave']).default('new-wave'),
  bio: i18n,
  tracks: z.array(z.object({ title: z.string().trim().min(1).max(120), year: z.number().int().min(1980).max(2100).optional().nullable(), album: z.string().trim().max(120).default('') })).max(50).default([]),
  imageUrl: z.union([z.string().trim().url('Must be a URL'), z.literal('')]).default(''),
  palette: z.array(z.string().regex(/^#[0-9a-f]{6}$/i, 'Hex color')).length(2).default(['#e11d2e', '#0f7b3e']),
  featured: z.boolean().default(false),
  clues: z.array(z.string().trim().min(1).max(120)).max(6).default([]),
});
const cleanTracks = (b) => ({ ...b, tracks: b.tracks?.map(({ year, ...tr }) => (year ? { ...tr, year } : tr)) });

r.get('/artists', async (_req, res) => res.json({ items: await Artist.find().sort({ name: 1 }).lean() }));
r.post('/artists', validate({ body: artistBody }), async (req, res) => res.status(201).json({ item: await Artist.create(cleanTracks(req.body)) }));
r.put('/artists/:id', idParam, validate({ body: artistBody }), async (req, res) => {
  res.json({ item: found(await Artist.findByIdAndUpdate(req.params.id, cleanTracks(req.body), { new: true, runValidators: true, overwrite: false }), 'Artist') });
});
r.delete('/artists/:id', idParam, async (req, res) => {
  found(await Artist.findByIdAndDelete(req.params.id), 'Artist');
  await Question.deleteMany({ artist: req.params.id, source: 'generated' });
  res.status(204).end();
});

// ---------- Games ----------
const gameBody = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(60),
  type: z.enum(GAME_TYPES),
  title: i18n, description: i18n,
  icon: z.string().trim().max(40).default('Mic'),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).default('#e11d2e'),
  questionsPerRound: z.number().int().min(3).max(30),
  timePerQuestion: z.number().int().min(5).max(60),
  active: z.boolean().default(true), featured: z.boolean().default(false), order: z.number().int().default(0),
});
r.get('/games', async (_req, res) => res.json({ items: await Game.find().sort({ order: 1 }).lean() }));
r.post('/games', validate({ body: gameBody }), async (req, res) => res.status(201).json({ item: await Game.create(req.body) }));
r.put('/games/:id', idParam, validate({ body: gameBody }), async (req, res) => res.json({ item: found(await Game.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }), 'Game') }));
r.delete('/games/:id', idParam, async (req, res) => { found(await Game.findByIdAndDelete(req.params.id), 'Game'); res.status(204).end(); });

// ---------- Questions ----------
const questionBody = z.object({
  type: z.enum(QUESTION_TYPES),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  prompt: i18n,
  clues: z.array(i18n).max(6).default([]),
  options: z.array(i18n).min(2).max(6),
  answerIndex: z.number().int().min(0),
  explanation: i18nOptional.optional(),
  artist: objectId.nullable().optional(),
  active: z.boolean().default(true),
}).refine((q) => q.answerIndex < q.options.length, { message: 'Correct answer must be one of the options', path: ['answerIndex'] });

r.get('/questions', validate({ query: page.extend({ type: z.enum(QUESTION_TYPES).optional(), difficulty: z.enum(['easy', 'medium', 'hard']).optional(), source: z.enum(['manual', 'generated']).optional() }) }), async (req, res) => {
  const { q, page: p, limit, type, difficulty, source } = req.q;
  const filter = {};
  if (type) filter.type = type;
  if (difficulty) filter.difficulty = difficulty;
  if (source) filter.source = source;
  if (q) filter['prompt.en'] = { $regex: escape(q), $options: 'i' };
  const [items, total] = await Promise.all([Question.find(filter).sort({ updatedAt: -1 }).skip((p - 1) * limit).limit(limit).lean(), Question.countDocuments(filter)]);
  res.json({ items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});
r.post('/questions', validate({ body: questionBody }), async (req, res) => res.status(201).json({ item: await Question.create({ ...req.body, source: 'manual' }) }));
r.put('/questions/:id', idParam, validate({ body: questionBody }), async (req, res) => {
  res.json({ item: found(await Question.findByIdAndUpdate(req.params.id, { ...req.body, source: 'manual' }, { new: true, runValidators: true }), 'Question') });
});
r.delete('/questions/:id', idParam, async (req, res) => { found(await Question.findByIdAndDelete(req.params.id), 'Question'); res.status(204).end(); });
r.post('/questions/regenerate', async (_req, res) => res.json(await regenerateQuestions()));

// ---------- Challenges ----------
const challengeBody = z.object({
  title: i18n, description: i18n,
  gameSlug: z.string().trim().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  targetScore: z.number().int().min(0).max(100000),
  bonusXp: z.number().int().min(0).max(5000),
  startsAt: z.coerce.date(), endsAt: z.coerce.date(),
  active: z.boolean().default(true),
}).refine((c) => c.endsAt > c.startsAt, { message: 'End must be after start', path: ['endsAt'] });
const checkGame = async (slug) => { if (!(await Game.exists({ slug }))) throw new HttpError(400, 'Unknown game', { field: 'gameSlug' }); };

r.get('/challenges', async (_req, res) => res.json({ items: await Challenge.find().sort({ startsAt: -1 }).lean() }));
r.post('/challenges', validate({ body: challengeBody }), async (req, res) => { await checkGame(req.body.gameSlug); res.status(201).json({ item: await Challenge.create(req.body) }); });
r.put('/challenges/:id', idParam, validate({ body: challengeBody }), async (req, res) => {
  await checkGame(req.body.gameSlug);
  res.json({ item: found(await Challenge.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }), 'Challenge') });
});
r.delete('/challenges/:id', idParam, async (req, res) => { found(await Challenge.findByIdAndDelete(req.params.id), 'Challenge'); res.status(204).end(); });

// ---------- Moderation ----------
r.get('/posts', validate({ query: page.extend({ filter: z.enum(['all', 'reported', 'hidden']).default('all') }) }), async (req, res) => {
  const { page: p, limit, filter: f, q } = req.q;
  const filter = f === 'reported' ? { 'reports.0': { $exists: true } } : f === 'hidden' ? { status: 'hidden' } : {};
  if (q) filter.body = { $regex: escape(q), $options: 'i' };
  const [items, total] = await Promise.all([
    Post.find(filter).sort({ createdAt: -1 }).skip((p - 1) * limit).limit(limit).populate('user', 'username email').lean(),
    Post.countDocuments(filter),
  ]);
  res.json({ items: items.map((x) => ({ ...x, reportCount: x.reports.length, likeCount: x.likes.length })), total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});
r.patch('/posts/:id', idParam, validate({ body: z.object({ status: z.enum(['visible', 'hidden']).optional(), clearReports: z.boolean().optional() }) }), async (req, res) => {
  const update = { ...(req.body.status ? { status: req.body.status } : {}), ...(req.body.clearReports ? { reports: [] } : {}) };
  res.json({ item: found(await Post.findByIdAndUpdate(req.params.id, update, { new: true }), 'Post') });
});
r.delete('/posts/:id', idParam, async (req, res) => { found(await Post.findByIdAndDelete(req.params.id), 'Post'); res.status(204).end(); });

export default r;
