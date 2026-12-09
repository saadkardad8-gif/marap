import { Game } from '../models/Game.js';
import { Question } from '../models/Question.js';
import { GameSession } from '../models/GameSession.js';
import { Challenge } from '../models/Challenge.js';
import { User } from '../models/User.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { moroccoDate, previousDate, seededRandom, shuffle } from '../utils/dates.js';
import { unlockAchievements, levelFromXp, rankFromXp } from '../utils/progression.js';

export const FEEDBACK_DELAY_MS = 1400; // client shows the answer animation for this long
const GRACE_MS = 2500; // network latency allowance
const BASE_POINTS = { easy: 100, medium: 150, hard: 200 };
export const DAILY = { slug: 'daily', count: 5, time: 20 };

/** Shape a question for the player: no answer, options in shuffled order. */
function present(q, order) {
  return {
    id: q._id,
    type: q.type,
    difficulty: q.difficulty,
    prompt: q.prompt,
    clues: q.clues,
    options: order.map((i) => q.options[i]),
  };
}

async function pickQuestions({ type, difficulty, count }) {
  const match = { active: true, ...(type ? { type } : {}) };
  const primary = await Question.aggregate([
    { $match: difficulty && difficulty !== 'mixed' ? { ...match, difficulty } : match },
    { $sample: { size: count } },
  ]);
  if (primary.length >= count) return primary;
  // Not enough at this difficulty: top up from the rest of the pool.
  const extra = await Question.aggregate([
    { $match: { ...match, _id: { $nin: primary.map((q) => q._id) } } },
    { $sample: { size: count - primary.length } },
  ]);
  return [...primary, ...extra];
}

async function pickDailyQuestions(date) {
  const all = await Question.find({ active: true }).sort({ _id: 1 }).lean();
  return shuffle(all, seededRandom(`marap-${date}`)).slice(0, DAILY.count);
}

async function createSession({ user, gameSlug, gameType, mode, difficulty, time, questions, challenge = null, dailyDate = '' }) {
  if (questions.length === 0) throw new HttpError(409, 'No questions available for this game yet');
  const now = Date.now();
  const answers = questions.map((q, i) => ({
    question: q._id,
    order: shuffle(q.options.map((_, idx) => idx)),
    servedAt: i === 0 ? new Date(now) : null,
  }));
  const session = await GameSession.create({
    user: user?._id ?? null, gameSlug, gameType, mode, difficulty, timePerQuestion: time, answers, challenge, dailyDate,
  });
  return {
    sessionId: session._id,
    gameSlug, mode, difficulty,
    timePerQuestion: time,
    feedbackDelayMs: FEEDBACK_DELAY_MS,
    questions: questions.map((q, i) => present(q, answers[i].order)),
  };
}

export async function startGame({ user, gameSlug, difficulty = 'medium', challengeId }) {
  let challenge = null;
  if (challengeId) {
    challenge = await Challenge.findById(challengeId);
    const now = new Date();
    if (!challenge || !challenge.active || challenge.startsAt > now || challenge.endsAt < now) throw new HttpError(410, 'This challenge is not running');
    gameSlug = challenge.gameSlug;
    difficulty = challenge.difficulty;
  }
  const game = await Game.findOne({ slug: gameSlug, active: true });
  if (!game) throw notFound('Game');
  const questions = await pickQuestions({ type: game.type, difficulty, count: game.questionsPerRound });
  return createSession({
    user, gameSlug: game.slug, gameType: game.type, mode: challenge ? 'challenge' : 'normal',
    difficulty, time: game.timePerQuestion, questions, challenge: challenge?._id ?? null,
  });
}

export async function dailyStatus(user) {
  const date = moroccoDate();
  const done = user ? await GameSession.findOne({ user: user._id, mode: 'daily', dailyDate: date, status: 'finished' }).lean() : null;
  return { date, played: Boolean(done), result: done ? { score: done.score, correct: done.correctCount, total: done.answers.length } : null, questionCount: DAILY.count, timePerQuestion: DAILY.time };
}

export async function startDaily({ user }) {
  const date = moroccoDate();
  if (user) {
    const done = await GameSession.exists({ user: user._id, mode: 'daily', dailyDate: date, status: 'finished' });
    if (done) throw new HttpError(409, 'You already played today\'s daily. Come back tomorrow!');
  }
  const questions = await pickDailyQuestions(date);
  return createSession({ user, gameSlug: DAILY.slug, gameType: 'mixed', mode: 'daily', difficulty: 'mixed', time: DAILY.time, questions, dailyDate: date });
}

async function loadOwnedSession(sessionId, user) {
  const session = await GameSession.findById(sessionId);
  if (!session) throw notFound('Game session');
  const owner = session.user?.toString() ?? null;
  if (owner !== (user?._id?.toString() ?? null)) throw new HttpError(403, 'This is not your game');
  return session;
}

export async function submitAnswer({ user, sessionId, questionId, choice }) {
  const session = await loadOwnedSession(sessionId, user);
  if (session.status !== 'active') throw new HttpError(409, 'This game is already finished');
  const idx = session.answers.findIndex((a) => !a.answered);
  if (idx === -1) throw new HttpError(409, 'All questions already answered');
  const slot = session.answers[idx];
  if (slot.question.toString() !== questionId) throw new HttpError(409, 'Answer the current question first');

  const q = await Question.findById(slot.question).lean();
  if (!q) throw notFound('Question');

  const limitMs = session.timePerQuestion * 1000;
  const elapsed = Date.now() - new Date(slot.servedAt).getTime();
  const timedOut = choice === null || elapsed > limitMs + GRACE_MS;
  const displayedCorrect = slot.order.indexOf(q.answerIndex);
  const correct = !timedOut && choice === displayedCorrect;

  let points = 0;
  if (correct) {
    session.currentStreak += 1;
    session.maxStreak = Math.max(session.maxStreak, session.currentStreak);
    const base = BASE_POINTS[q.difficulty] ?? 150;
    const speed = Math.max(0, 1 - Math.min(elapsed, limitMs) / limitMs);
    const streakMultiplier = 1 + Math.min(session.currentStreak - 1, 5) * 0.1;
    points = Math.round((base + speed * 100) * streakMultiplier);
    session.correctCount += 1;
  } else {
    session.currentStreak = 0;
  }

  Object.assign(slot, { answered: true, choice: timedOut ? null : choice, correct, points, timeMs: Math.min(elapsed, limitMs) });
  session.score += points;
  const next = session.answers[idx + 1];
  if (next) next.servedAt = new Date(Date.now() + FEEDBACK_DELAY_MS);
  await session.save();

  return {
    correct, timedOut, points,
    correctIndex: displayedCorrect,
    explanation: q.explanation ?? null,
    score: session.score,
    streak: session.currentStreak,
    remaining: session.answers.length - idx - 1,
  };
}

export async function finishGame({ user, sessionId }) {
  const session = await loadOwnedSession(sessionId, user);
  if (session.status === 'finished') return summarize(session, null);

  // Unanswered questions count as misses (player quit early or time ran out).
  session.answers.forEach((a) => { if (!a.answered) Object.assign(a, { answered: true, correct: false, points: 0 }); });
  const total = session.answers.length;
  const perfect = session.correctCount === total;

  let challengeMet = false;
  let bonusXp = 0;
  if (session.mode === 'challenge' && session.challenge) {
    const ch = await Challenge.findById(session.challenge).lean();
    if (ch && session.score >= ch.targetScore) { challengeMet = true; bonusXp += ch.bonusXp; }
  }
  if (session.mode === 'daily') bonusXp += 30;
  if (perfect) bonusXp += 50;
  session.xpEarned = Math.round(session.score / 10) + session.correctCount * 2 + bonusXp;
  session.status = 'finished';
  session.finishedAt = new Date();
  await session.save();

  let progress = null;
  if (user) {
    const u = await User.findById(user._id);
    const levelBefore = levelFromXp(u.xp);
    u.xp += session.xpEarned;
    u.stats.gamesPlayed += 1;
    u.stats.answered += total;
    u.stats.correct += session.correctCount;
    if (perfect) u.stats.perfectRounds += 1;
    u.stats.bestAnswerStreak = Math.max(u.stats.bestAnswerStreak, session.maxStreak);
    u.stats.fastAnswers += session.answers.filter((a) => a.correct && a.timeMs !== null && a.timeMs < 3000).length;
    if (session.mode === 'challenge') u.stats.challengesPlayed += 1;
    if (session.mode === 'daily') {
      u.stats.dailiesPlayed += 1;
      const today = session.dailyDate;
      if (u.dailyStreak.lastDate !== today) {
        u.dailyStreak.count = u.dailyStreak.lastDate === previousDate(today) ? u.dailyStreak.count + 1 : 1;
        u.dailyStreak.lastDate = today;
      }
    }
    const unlocked = unlockAchievements(u);
    await u.save();
    progress = { xp: u.xp, level: levelFromXp(u.xp), leveledUp: levelFromXp(u.xp) > levelBefore, rank: rankFromXp(u.xp), unlocked, dailyStreak: u.dailyStreak.count };
  }
  if (session.gameSlug !== DAILY.slug) await Game.updateOne({ slug: session.gameSlug }, { $inc: { plays: 1 } });

  return summarize(session, progress, challengeMet);
}

async function summarize(session, progress, challengeMet = false) {
  const qs = await Question.find({ _id: { $in: session.answers.map((a) => a.question) } }).lean();
  const byId = new Map(qs.map((q) => [q._id.toString(), q]));
  return {
    sessionId: session._id,
    gameSlug: session.gameSlug,
    mode: session.mode,
    score: session.score,
    correct: session.correctCount,
    total: session.answers.length,
    maxStreak: session.maxStreak,
    xpEarned: session.xpEarned,
    challengeMet,
    progress,
    review: session.answers.map((a) => {
      const q = byId.get(a.question.toString());
      return q ? { prompt: q.prompt, answer: q.options[q.answerIndex], correct: a.correct, points: a.points, timeMs: a.timeMs } : null;
    }).filter(Boolean),
  };
}
