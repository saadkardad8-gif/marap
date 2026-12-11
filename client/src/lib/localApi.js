// Browser-only backend used by the GitHub Pages build (VITE_STATIC=1).
// Content comes from the same catalog as the server; the player's progress lives in localStorage.
// Scoring mirrors server/src/services/gameEngine.js. Without a server it cannot be tamper-proof,
// which is fine: there is no shared leaderboard in this build.
import { challenges as rawChallenges } from '../../../server/src/data/catalog.js';
import { moroccoDate, previousDate, seededRandom, shuffle, artists, games, questions, questionById } from './content.js';
import { ACHIEVEMENT_KEYS, levelFromXp, rankFromXp } from './progression.js';
import { fetchDbArtists, mergeArtists } from './artistsDb.js';
import { isSafePhoto } from './photo.js';
import { fetchLeaderboard, fetchPublicPlayer, leaderboardEnabled } from './leaderboard.js';

const FEEDBACK_DELAY_MS = 1400;
const GRACE_MS = 2500;
const BASE_POINTS = { easy: 100, medium: 150, hard: 200 };
const DAILY = { slug: 'daily', count: 5, time: 20 };
const PLAYER_KEY = 'marap_player';
const HISTORY_KEY = 'marap_history';

class LocalError extends Error {
  constructor(status, message, fields) { super(message); this.status = status; this.fields = fields || {}; }
}


// Challenges repeat weekly so the static site always has some running.
function currentChallenges(now = new Date()) {
  const week = 7 * 86400e3;
  const anchor = new Date(Math.floor(now.getTime() / week) * week + week / 2); // fixed within the week
  return rawChallenges(anchor).map((c, i) => ({ ...c, _id: `c${i}`, active: true, startsAt: c.startsAt.toISOString(), endsAt: c.endsAt.toISOString() }))
    .filter((c) => new Date(c.endsAt) >= now)
    .map((c) => ({ ...c, live: new Date(c.startsAt) <= now }));
}

/* ---------- local player ---------- */
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => {
  localStorage.setItem(k, JSON.stringify(v));
  // Lets the cloud save (signed-in players) know there is new progress to upload.
  if (k === PLAYER_KEY || k === HISTORY_KEY) window.dispatchEvent(new Event('marap:progress'));
};

function newPlayer() {
  return {
    _id: 'me', username: 'Joueur', role: 'user', city: '', bio: '', favoriteArtist: null,
    avatarHue: Math.floor(Math.random() * 360), xp: 0,
    stats: { gamesPlayed: 0, answered: 0, correct: 0, perfectRounds: 0, bestAnswerStreak: 0, fastAnswers: 0, dailiesPlayed: 0, challengesPlayed: 0 },
    dailyStreak: { count: 0, lastDate: '' }, achievements: [], dailyResults: {}, createdAt: new Date().toISOString(),
  };
}
const player = () => { let p = read(PLAYER_KEY, null); if (!p) { p = newPlayer(); write(PLAYER_KEY, p); } return p; };
const decorate = (u) => ({ ...u, level: levelFromXp(u.xp), rank: rankFromXp(u.xp) });
const publicPlayer = (u = player()) => { const { dailyResults, ...rest } = u; return decorate(rest); };

/* ---------- game sessions (memory only; a page reload ends the round) ---------- */
const sessions = new Map();
const present = (q, order) => ({ id: q._id, type: q.type, difficulty: q.difficulty, prompt: q.prompt, clues: q.clues, options: order.map((i) => q.options[i]) });

function pickQuestions({ type, difficulty, count }) {
  const pool = questions.filter((q) => q.type === type);
  const primary = shuffle(difficulty && difficulty !== 'mixed' ? pool.filter((q) => q.difficulty === difficulty) : pool).slice(0, count);
  if (primary.length >= count) return primary;
  const extra = shuffle(pool.filter((q) => !primary.includes(q))).slice(0, count - primary.length);
  return [...primary, ...extra];
}

function createSession({ gameSlug, gameType, mode, difficulty, time, qs, challenge = null, dailyDate = '' }) {
  if (!qs.length) throw new LocalError(409, 'No questions available for this game yet');
  const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const answers = qs.map((q, i) => ({ question: q._id, order: shuffle(q.options.map((_, k) => k)), servedAt: i === 0 ? Date.now() : null, answered: false, correct: false, points: 0, timeMs: null }));
  sessions.set(id, { id, gameSlug, gameType, mode, difficulty, timePerQuestion: time, answers, challenge, dailyDate, score: 0, correctCount: 0, currentStreak: 0, maxStreak: 0, status: 'active', xpEarned: 0 });
  return { sessionId: id, gameSlug, mode, difficulty, timePerQuestion: time, feedbackDelayMs: FEEDBACK_DELAY_MS, questions: qs.map((q, i) => present(q, answers[i].order)) };
}

function startGame({ gameSlug, difficulty = 'medium', challengeId }) {
  let challenge = null;
  if (challengeId) {
    challenge = currentChallenges().find((c) => c._id === challengeId && c.live);
    if (!challenge) throw new LocalError(410, 'This challenge is not running');
    gameSlug = challenge.gameSlug; difficulty = challenge.difficulty;
  }
  const game = games.find((g) => g.slug === gameSlug);
  if (!game) throw new LocalError(404, 'Game not found');
  return createSession({ gameSlug: game.slug, gameType: game.type, mode: challenge ? 'challenge' : 'normal', difficulty, time: game.timePerQuestion, qs: pickQuestions({ type: game.type, difficulty, count: game.questionsPerRound }), challenge });
}

function dailyStatus() {
  const date = moroccoDate();
  const result = player().dailyResults?.[date] ?? null;
  return { date, played: Boolean(result), result, questionCount: DAILY.count, timePerQuestion: DAILY.time };
}

function startDaily() {
  const date = moroccoDate();
  if (player().dailyResults?.[date]) throw new LocalError(409, 'You already played today\'s daily. Come back tomorrow!');
  const qs = shuffle(questions, seededRandom(`marap-${date}`)).slice(0, DAILY.count);
  return createSession({ gameSlug: DAILY.slug, gameType: 'mixed', mode: 'daily', difficulty: 'mixed', time: DAILY.time, qs, dailyDate: date });
}

function submitAnswer(id, { questionId, choice }) {
  const s = sessions.get(id);
  if (!s) throw new LocalError(404, 'Game session not found');
  if (s.status !== 'active') throw new LocalError(409, 'This game is already finished');
  const idx = s.answers.findIndex((a) => !a.answered);
  if (idx === -1) throw new LocalError(409, 'All questions already answered');
  const slot = s.answers[idx];
  if (slot.question !== questionId) throw new LocalError(409, 'Answer the current question first');
  const q = questionById.get(slot.question);
  const limitMs = s.timePerQuestion * 1000;
  const elapsed = Date.now() - slot.servedAt;
  const timedOut = choice === null || elapsed > limitMs + GRACE_MS;
  const displayedCorrect = slot.order.indexOf(q.answerIndex);
  const correct = !timedOut && choice === displayedCorrect;
  let points = 0;
  if (correct) {
    s.currentStreak += 1;
    s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
    const speed = Math.max(0, 1 - Math.min(elapsed, limitMs) / limitMs);
    points = Math.round(((BASE_POINTS[q.difficulty] ?? 150) + speed * 100) * (1 + Math.min(s.currentStreak - 1, 5) * 0.1));
    s.correctCount += 1;
  } else s.currentStreak = 0;
  Object.assign(slot, { answered: true, choice: timedOut ? null : choice, correct, points, timeMs: Math.min(elapsed, limitMs) });
  s.score += points;
  const next = s.answers[idx + 1];
  if (next) next.servedAt = Date.now() + FEEDBACK_DELAY_MS;
  return { correct, timedOut, points, correctIndex: displayedCorrect, explanation: q.explanation ?? null, score: s.score, streak: s.currentStreak, remaining: s.answers.length - idx - 1 };
}

const ACHIEVEMENT_TESTS = {
  'first-blood': (u) => u.stats.gamesPlayed >= 1,
  'perfect-round': (u) => u.stats.perfectRounds >= 1,
  'on-fire': (u) => u.stats.bestAnswerStreak >= 10,
  speedster: (u) => u.stats.fastAnswers >= 20,
  marathon: (u) => u.stats.gamesPlayed >= 25,
  encyclopedia: (u) => u.stats.correct >= 250,
  'xp-1000': (u) => u.xp >= 1000,
  'xp-5000': (u) => u.xp >= 5000,
  'daily-3': (u) => u.dailyStreak.count >= 3,
  'daily-7': (u) => u.dailyStreak.count >= 7,
  challenger: (u) => u.stats.challengesPlayed >= 1,
};

function finishGame(id) {
  const s = sessions.get(id);
  if (!s) throw new LocalError(404, 'Game session not found');
  if (s.status === 'finished') return summarize(s, s.progress ?? null, s.challengeMet);
  s.answers.forEach((a) => { if (!a.answered) Object.assign(a, { answered: true, correct: false, points: 0 }); });
  const total = s.answers.length;
  const perfect = s.correctCount === total;
  let bonusXp = 0;
  s.challengeMet = Boolean(s.challenge && s.score >= s.challenge.targetScore);
  if (s.challengeMet) bonusXp += s.challenge.bonusXp;
  if (s.mode === 'daily') bonusXp += 30;
  if (perfect) bonusXp += 50;
  s.xpEarned = Math.round(s.score / 10) + s.correctCount * 2 + bonusXp;
  s.status = 'finished';

  const u = player();
  const levelBefore = levelFromXp(u.xp);
  u.xp += s.xpEarned;
  u.stats.gamesPlayed += 1;
  u.stats.answered += total;
  u.stats.correct += s.correctCount;
  if (perfect) u.stats.perfectRounds += 1;
  u.stats.bestAnswerStreak = Math.max(u.stats.bestAnswerStreak, s.maxStreak);
  u.stats.fastAnswers += s.answers.filter((a) => a.correct && a.timeMs !== null && a.timeMs < 3000).length;
  if (s.mode === 'challenge') u.stats.challengesPlayed += 1;
  if (s.mode === 'daily') {
    u.stats.dailiesPlayed += 1;
    const today = s.dailyDate;
    if (u.dailyStreak.lastDate !== today) {
      u.dailyStreak.count = u.dailyStreak.lastDate === previousDate(today) ? u.dailyStreak.count + 1 : 1;
      u.dailyStreak.lastDate = today;
    }
    u.dailyResults = { ...u.dailyResults, [today]: { score: s.score, correct: s.correctCount, total } };
  }
  const owned = new Set(u.achievements.map((a) => a.key));
  const unlocked = ACHIEVEMENT_KEYS.filter((k) => !owned.has(k) && ACHIEVEMENT_TESTS[k]?.(u));
  unlocked.forEach((key) => u.achievements.push({ key, unlockedAt: new Date().toISOString() }));
  write(PLAYER_KEY, u);

  const history = read(HISTORY_KEY, []);
  history.unshift({ _id: s.id, gameSlug: s.gameSlug, mode: s.mode, difficulty: s.difficulty, score: s.score, correct: s.correctCount, total, xpEarned: s.xpEarned, finishedAt: new Date().toISOString() });
  write(HISTORY_KEY, history.slice(0, 30));

  s.progress = { xp: u.xp, level: levelFromXp(u.xp), leveledUp: levelFromXp(u.xp) > levelBefore, rank: rankFromXp(u.xp), unlocked, dailyStreak: u.dailyStreak.count };
  return summarize(s, s.progress, s.challengeMet);
}

/** Saves a finished client-only game (tier list, battle, Mystery MC, arcade) to the local profile. */
function recordExtra(body) {
  const gameSlug = String(body.gameSlug || '').slice(0, 40);
  if (!games.some((g) => g.slug === gameSlug)) throw new LocalError(404, 'Game not found');
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
  const score = clamp(body.score, 100000), correct = clamp(body.correct, 1000), total = clamp(body.total, 1000);
  const maxStreak = clamp(body.maxStreak, 1000), fast = clamp(body.fast, 1000);
  const xpEarned = clamp(body.xp ?? Math.round(score / 10) + correct * 2, 2000);
  const u = player();
  const levelBefore = levelFromXp(u.xp);
  u.xp += xpEarned;
  u.stats.gamesPlayed += 1;
  u.stats.answered += total;
  u.stats.correct += correct;
  if (total >= 5 && correct === total) u.stats.perfectRounds += 1; // a full round, not a one-shot guess
  u.stats.bestAnswerStreak = Math.max(u.stats.bestAnswerStreak, maxStreak);
  u.stats.fastAnswers += fast;
  const owned = new Set(u.achievements.map((x) => x.key));
  const unlocked = ACHIEVEMENT_KEYS.filter((k) => !owned.has(k) && ACHIEVEMENT_TESTS[k]?.(u));
  unlocked.forEach((key) => u.achievements.push({ key, unlockedAt: new Date().toISOString() }));
  write(PLAYER_KEY, u);
  const history = read(HISTORY_KEY, []);
  // `detail` is a short human summary for games without a score ("Champion: Manal", "Found in 3").
  const detail = typeof body.detail === 'string' ? body.detail.slice(0, 80) : '';
  history.unshift({ _id: `x${Date.now().toString(36)}`, gameSlug, mode: 'normal', difficulty: String(body.difficulty || 'mixed'), score, correct, total, xpEarned, detail, finishedAt: new Date().toISOString() });
  write(HISTORY_KEY, history.slice(0, 30));
  return { xpEarned, progress: { xp: u.xp, level: levelFromXp(u.xp), leveledUp: levelFromXp(u.xp) > levelBefore, rank: rankFromXp(u.xp), unlocked } };
}

function summarize(s, progress, challengeMet = false) {
  return {
    sessionId: s.id, gameSlug: s.gameSlug, mode: s.mode, score: s.score, correct: s.correctCount, total: s.answers.length,
    maxStreak: s.maxStreak, xpEarned: s.xpEarned, challengeMet, progress,
    review: s.answers.map((a) => { const q = questionById.get(a.question); return { prompt: q.prompt, answer: q.options[q.answerIndex], correct: a.correct, points: a.points, timeMs: a.timeMs }; }),
  };
}

/* ---------- routes ---------- */
const questionCount = (type) => questions.filter((q) => q.type === type).length;

function listArtists(p, artists) {
  const q = p.get('q')?.trim().toLowerCase();
  let list = artists.filter((a) =>
    (!q || [a.name, a.city, ...(a.styles || [])].some((v) => v?.toLowerCase().includes(q))) &&
    (!p.get('city') || a.city === p.get('city')) &&
    (!p.get('style') || (a.styles || []).includes(p.get('style'))) &&
    (!p.get('generation') || a.generation === p.get('generation')) &&
    (!p.get('featured') || a.featured === (p.get('featured') === 'true')));
  list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  return { artists: list };
}

function updateMe(body) {
  const u = player();
  const fields = {};
  if (body.username !== undefined) {
    const name = String(body.username).trim();
    if (name.length < 3) fields.username = 'At least 3 characters';
    else if (name.length > 24) fields.username = 'At most 24 characters';
    else if (!/^[A-Za-z0-9_.-]+$/.test(name)) fields.username = 'Letters, numbers, _ . - only';
    else u.username = name;
  }
  if (body.photo !== undefined) {
    if (body.photo === '' || isSafePhoto(body.photo)) u.photo = body.photo;
    else fields.photo = 'Unsupported picture';
  }
  if (Object.keys(fields).length) throw new LocalError(400, 'Validation failed', fields);
  for (const k of ['city', 'bio', 'avatarHue', 'favoriteArtist']) if (body[k] !== undefined) u[k] = body[k];
  write(PLAYER_KEY, u);
  return { user: publicPlayer(u) };
}

// `allArtists` = database artists merged over the bundled catalog (see artistsDb.js).
function route(method, path, body, allArtists = artists) {
  const url = new URL(path, 'http://local');
  const p = url.searchParams;
  const seg = url.pathname.split('/').filter(Boolean);
  const key = `${method} /${seg.join('/')}`;

  if (key === 'GET /games') return { games: games.map((g) => ({ ...g, questionCount: questionCount(g.type) })) };
  if (method === 'GET' && seg[0] === 'games' && seg[1]) {
    const g = games.find((x) => x.slug === seg[1]);
    if (!g) throw new LocalError(404, 'Game not found');
    return { game: { ...g, questionCount: questionCount(g.type) } };
  }
  if (key === 'GET /challenges') return { challenges: currentChallenges() };
  if (key === 'POST /play/start') return startGame(body || {});
  if (key === 'GET /play/daily') return dailyStatus();
  if (key === 'POST /play/extra') return recordExtra(body || {});
  if (key === 'POST /play/daily/start') return startDaily();
  if (method === 'POST' && seg[0] === 'play' && seg[1] === 'sessions') {
    if (seg[3] === 'answer') return submitAnswer(seg[2], body || {});
    if (seg[3] === 'finish') return finishGame(seg[2]);
  }
  if (key === 'GET /artists') return listArtists(p, allArtists);
  if (key === 'GET /artists/meta') {
    return { cities: [...new Set(allArtists.map((a) => a.city).filter(Boolean))].sort(), styles: [...new Set(allArtists.flatMap((a) => a.styles || []))].sort() };
  }
  if (method === 'GET' && seg[0] === 'artists' && seg[1]) {
    const a = allArtists.find((x) => x.slug === seg[1].toLowerCase());
    if (!a) throw new LocalError(404, 'Artist not found');
    const related = allArtists.filter((x) => x !== a && (x.generation === a.generation || (x.styles || []).some((s) => (a.styles || []).includes(s)))).slice(0, 4);
    return { artist: a, related };
  }
  if (key === 'GET /stats') {
    return { players: 1, artists: artists.length, questions: questions.length, games: games.length, played: player().stats.gamesPlayed };
  }
  if (key === 'GET /auth/me') return { user: publicPlayer() };
  if (key === 'PATCH /auth/me') return updateMe(body || {});
  if (key === 'DELETE /auth/me') { localStorage.removeItem(PLAYER_KEY); localStorage.removeItem(HISTORY_KEY); return { user: publicPlayer() }; }
  if (method === 'GET' && seg[0] === 'users') {
    const u = player();
    const fav = u.favoriteArtist ? artists.find((a) => a._id === u.favoriteArtist) : null;
    return { user: { ...publicPlayer(u), favoriteArtist: fav ? { _id: fav._id, name: fav.name, slug: fav.slug, palette: fav.palette } : null, position: null }, history: read(HISTORY_KEY, []).slice(0, 15) };
  }
  if (key === 'GET /leaderboard') {
    const u = publicPlayer();
    return { period: p.get('period') || 'all', players: u.xp > 0 ? [{ position: 1, ...u, periodXp: u.xp }] : [] };
  }
  if (key === 'GET /posts') return { posts: [] };
  throw new LocalError(404, 'Not available in this version');
}

/**
 * World leaderboard and other players' profiles come from the cloud (public cards, see leaderboard.js).
 * Returns null to fall back to the local routes (offline, or no Firebase config).
 */
async function cloudRoute(method, path, allArtists) {
  if (method !== 'GET' || !leaderboardEnabled) return null;
  const url = new URL(path, 'http://local');
  const seg = url.pathname.split('/').filter(Boolean);
  try {
    if (seg[0] === 'leaderboard') {
      const period = url.searchParams.get('period') === 'week' ? 'week' : 'all';
      const players = await fetchLeaderboard(period, Math.min(100, Number(url.searchParams.get('limit')) || 50));
      return { period, cloud: true, players };
    }
    if (seg[0] === 'users' && seg[1]) {
      const name = decodeURIComponent(seg[1]);
      if (name.toLowerCase() === String(player().username || '').toLowerCase()) return null; // my own profile: full local data
      const e = await fetchPublicPlayer(name);
      if (!e) throw new LocalError(404, 'Player not found');
      const fav = e.favoriteArtist ? allArtists.find((a) => a.slug === e.favoriteArtist || a._id === e.favoriteArtist) : null;
      return {
        user: {
          ...decorate({ ...e, _id: e.uid }),
          stats: { gamesPlayed: 0, answered: 0, correct: 0, perfectRounds: 0, bestAnswerStreak: 0, ...e.stats },
          dailyStreak: { count: e.dailyStreak || 0 },
          achievements: (e.achievements || []).map((key) => ({ key, unlockedAt: e.updatedAt || e.createdAt })),
          favoriteArtist: fav ? { _id: fav._id, name: fav.name, slug: fav.slug, palette: fav.palette } : null,
          public: true,
        },
        history: [],
      };
    }
  } catch (err) {
    if (err instanceof LocalError) throw err;
    return null; // network trouble: local fallback
  }
  return null;
}

export async function localApi(path, { method = 'GET', body } = {}) {
  await new Promise((r) => setTimeout(r, 0)); // keep callers asynchronous, like a network call
  // Artist pages read the database (public, cached); everything else stays local.
  const allArtists = path.startsWith('/artists') ? mergeArtists(await fetchDbArtists()) : artists;
  const cloud = await cloudRoute(method, path, allArtists);
  if (cloud) return structuredClone(cloud);
  return structuredClone(route(method, path, body, allArtists));
}
export { LocalError };
