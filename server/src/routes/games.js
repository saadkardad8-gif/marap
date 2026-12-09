import { Router } from 'express';
import { z } from 'zod';
import { Game } from '../models/Game.js';
import { Question } from '../models/Question.js';
import { Challenge } from '../models/Challenge.js';
import { validate, objectId } from '../middleware/validate.js';
import { optionalAuth } from '../middleware/auth.js';
import { notFound } from '../utils/httpError.js';
import { startGame, startDaily, dailyStatus, submitAnswer, finishGame } from '../services/gameEngine.js';

const r = Router();

r.get('/games', async (_req, res) => {
  const [games, counts] = await Promise.all([
    Game.find({ active: true }).sort({ order: 1 }).lean(),
    Question.aggregate([{ $match: { active: true } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
  ]);
  const byType = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  res.json({ games: games.map((g) => ({ ...g, questionCount: byType[g.type] || 0 })) });
});

r.get('/games/:slug', async (req, res) => {
  const game = await Game.findOne({ slug: req.params.slug, active: true }).lean();
  if (!game) throw notFound('Game');
  const questionCount = await Question.countDocuments({ type: game.type, active: true });
  res.json({ game: { ...game, questionCount } });
});

r.get('/challenges', async (_req, res) => {
  const now = new Date();
  const challenges = await Challenge.find({ active: true, endsAt: { $gte: now } }).sort({ endsAt: 1 }).lean();
  res.json({ challenges: challenges.map((c) => ({ ...c, live: c.startsAt <= now })) });
});

r.post('/play/start', optionalAuth, validate({ body: z.object({
  gameSlug: z.string().trim().min(1).max(60).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('medium'),
  challengeId: objectId.optional(),
}).refine((b) => b.gameSlug || b.challengeId, 'gameSlug or challengeId is required') }), async (req, res) => {
  res.status(201).json(await startGame({ user: req.user, ...req.body }));
});

r.get('/play/daily', optionalAuth, async (req, res) => res.json(await dailyStatus(req.user)));
r.post('/play/daily/start', optionalAuth, async (req, res) => res.status(201).json(await startDaily({ user: req.user })));

r.post('/play/sessions/:id/answer', optionalAuth, validate({
  params: z.object({ id: objectId }),
  body: z.object({ questionId: objectId, choice: z.number().int().min(0).max(5).nullable() }),
}), async (req, res) => {
  res.json(await submitAnswer({ user: req.user, sessionId: req.params.id, ...req.body }));
});

r.post('/play/sessions/:id/finish', optionalAuth, validate({ params: z.object({ id: objectId }) }), async (req, res) => {
  res.json(await finishGame({ user: req.user, sessionId: req.params.id }));
});

export default r;
