import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Post } from '../models/Post.js';
import { GameSession } from '../models/GameSession.js';
import { Game } from '../models/Game.js';
import { Question } from '../models/Question.js';
import { Artist } from '../models/Artist.js';
import { validate, objectId } from '../middleware/validate.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { levelFromXp, rankFromXp } from '../utils/progression.js';

const r = Router();
const publicFields = 'username city bio avatarHue xp stats achievements dailyStreak role createdAt favoriteArtist';
const decorate = (u) => ({ ...u, level: levelFromXp(u.xp), rank: rankFromXp(u.xp) });

// Leaderboard: all-time XP, or XP earned from games finished in the last 7 days.
r.get('/leaderboard', validate({ query: z.object({ period: z.enum(['all', 'week']).default('all'), limit: z.coerce.number().int().min(3).max(100).default(50) }) }), async (req, res) => {
  const { period, limit } = req.q;
  if (period === 'all') {
    const users = await User.find({ banned: false, role: 'user' }).sort({ xp: -1, createdAt: 1 }).limit(limit).select('username city avatarHue xp stats').lean();
    return res.json({ period, players: users.map((u, i) => ({ position: i + 1, ...decorate(u), periodXp: u.xp })) });
  }
  const since = new Date(Date.now() - 7 * 86400e3);
  const rows = await GameSession.aggregate([
    { $match: { status: 'finished', user: { $ne: null }, finishedAt: { $gte: since } } },
    { $group: { _id: '$user', periodXp: { $sum: '$xpEarned' }, games: { $sum: 1 } } },
    { $sort: { periodXp: -1 } },
    { $limit: limit * 2 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
    { $unwind: '$u' },
    { $match: { 'u.banned': false, 'u.role': 'user' } },
    { $limit: limit },
  ]);
  res.json({ period, players: rows.map((row, i) => ({ position: i + 1, ...decorate({ _id: row.u._id, username: row.u.username, city: row.u.city, avatarHue: row.u.avatarHue, xp: row.u.xp, stats: row.u.stats }), periodXp: row.periodXp, games: row.games })) });
});

r.get('/users/:username', async (req, res) => {
  const user = await User.findOne({ username: req.params.username, banned: false }).select(publicFields).populate('favoriteArtist', 'name slug palette').lean();
  if (!user) throw notFound('Player');
  const [position, history] = await Promise.all([
    User.countDocuments({ role: 'user', banned: false, xp: { $gt: user.xp } }),
    GameSession.find({ user: user._id, status: 'finished' }).sort({ finishedAt: -1 }).limit(15).select('gameSlug mode score correctCount answers xpEarned finishedAt difficulty').lean(),
  ]);
  res.json({
    user: { ...decorate(user), position: user.role === 'user' ? position + 1 : null },
    history: history.map((h) => ({ _id: h._id, gameSlug: h.gameSlug, mode: h.mode, difficulty: h.difficulty, score: h.score, correct: h.correctCount, total: h.answers.length, xpEarned: h.xpEarned, finishedAt: h.finishedAt })),
  });
});

r.get('/stats', async (_req, res) => {
  const [players, artists, questions, games, played] = await Promise.all([
    User.countDocuments({ role: 'user' }), Artist.estimatedDocumentCount(), Question.countDocuments({ active: true }),
    Game.countDocuments({ active: true }), GameSession.countDocuments({ status: 'finished' }),
  ]);
  res.json({ players, artists, questions, games, played });
});

// Community wall
r.get('/posts', optionalAuth, validate({ query: z.object({ before: z.string().datetime().optional(), limit: z.coerce.number().int().min(1).max(50).default(20) }) }), async (req, res) => {
  const filter = { status: 'visible', ...(req.q.before ? { createdAt: { $lt: new Date(req.q.before) } } : {}) };
  const posts = await Post.find(filter).sort({ createdAt: -1 }).limit(req.q.limit).populate('user', 'username avatarHue xp city').lean();
  const me = req.user?._id?.toString();
  res.json({
    posts: posts.filter((p) => p.user).map((p) => ({
      _id: p._id, body: p.body, createdAt: p.createdAt,
      user: { ...p.user, level: levelFromXp(p.user.xp) },
      likes: p.likes.length, liked: me ? p.likes.some((l) => l.toString() === me) : false,
      reported: me ? p.reports.some((l) => l.toString() === me) : false,
      mine: me === p.user._id.toString(),
    })),
  });
});

r.post('/posts', requireAuth, validate({ body: z.object({ body: z.string().trim().min(2, 'Too short').max(280, 'Max 280 characters') }) }), async (req, res) => {
  const recent = await Post.countDocuments({ user: req.user._id, createdAt: { $gte: new Date(Date.now() - 60e3) } });
  if (recent >= 3) throw new HttpError(429, 'Slow down, max 3 posts per minute');
  const post = await Post.create({ user: req.user._id, body: req.body.body });
  res.status(201).json({ post: { _id: post._id, body: post.body, createdAt: post.createdAt, user: { _id: req.user._id, username: req.user.username, avatarHue: req.user.avatarHue, xp: req.user.xp, city: req.user.city, level: levelFromXp(req.user.xp) }, likes: 0, liked: false, reported: false, mine: true } });
});

const idParam = validate({ params: z.object({ id: objectId }) });

r.post('/posts/:id/like', requireAuth, idParam, async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, status: 'visible' });
  if (!post) throw notFound('Post');
  const uid = req.user._id;
  const has = post.likes.some((l) => l.equals(uid));
  await Post.updateOne({ _id: post._id }, has ? { $pull: { likes: uid } } : { $addToSet: { likes: uid } });
  res.json({ liked: !has, likes: post.likes.length + (has ? -1 : 1) });
});

r.post('/posts/:id/report', requireAuth, idParam, async (req, res) => {
  const result = await Post.updateOne({ _id: req.params.id }, { $addToSet: { reports: req.user._id } });
  if (!result.matchedCount) throw notFound('Post');
  res.json({ reported: true });
});

r.delete('/posts/:id', requireAuth, idParam, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw notFound('Post');
  if (!post.user.equals(req.user._id) && req.user.role !== 'admin') throw new HttpError(403, 'You can only delete your own posts');
  await post.deleteOne();
  res.status(204).end();
});

export default r;
