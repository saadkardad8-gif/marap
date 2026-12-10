// Browser-only backend used by the GitHub Pages build (VITE_STATIC=1).
// Content comes from the same catalog as the server; the player's progress lives in localStorage.
// Scoring mirrors server/src/services/gameEngine.js. Without a server it cannot be tamper-proof,
// which is fine: there is no shared leaderboard in this build.
import { artists as rawArtists, games as rawGames, bars, quiz, challenges as rawChallenges } from '../../../server/src/data/catalog.js';
import { ACHIEVEMENT_KEYS, levelFromXp, rankFromXp } from './progression.js';

const FEEDBACK_DELAY_MS = 1400;
const GRACE_MS = 2500;
const BASE_POINTS = { easy: 100, medium: 150, hard: 200 };
const DAILY = { slug: 'daily', count: 5, time: 20 };
const PLAYER_KEY = 'marap_player';
const HISTORY_KEY = 'marap_history';

class LocalError extends Error {
  constructor(status, message, fields) { super(message); this.status = status; this.fields = fields || {}; }
}

/* ---------- helpers (same as server/src/utils/dates.js) ---------- */
const moroccoDate = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const previousDate = (iso) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
function seededRandom(seedStr) {
  let h = 2166136261;
  for (const c of seedStr) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const t3 = (en, fr, dr) => ({ en, fr: fr ?? en, dr: dr ?? en });
const loc = (v) => (typeof v === 'string' ? t3(v) : v);

/* ---------- content ---------- */
const BUILT_AT = new Date('2026-01-01T00:00:00Z');
const artists = rawArtists.map((a) => ({ ...a, _id: a.slug, imageUrl: a.imageUrl || '', createdAt: BUILT_AT.toISOString() }));
const games = rawGames.map((g) => ({ ...g, _id: g.slug, active: true, plays: 0 }));

function buildQuestions() {
  const rand = seededRandom('marap-content'); // stable ids and distractors between visits
  const pick = (arr) => shuffle(arr, rand);
  const out = [];
  bars.forEach(([bar, options, en, fr, dr, difficulty]) => out.push({
    type: 'complete-lyrics', difficulty, prompt: t3('Finish the bar', 'Complète la rime', 'كمّل البار'),
    clues: [loc(bar)], options: options.map(loc), answerIndex: 0, explanation: { en, fr, dr },
  }));
  quiz.forEach(([prompt, options, answerIndex, difficulty]) => out.push({ type: 'quiz', difficulty, prompt, clues: [], options: options.map(loc), answerIndex }));
  out.push(
    { type: 'guess-song', difficulty: 'medium', prompt: t3('Which release title means "Moroccans until death"?', 'Quel titre veut dire « Marocains jusqu’à la mort » ?', 'شمن عنوان كيعني «مغاربة حتى للموت»؟'), clues: [], options: ['Mgharba Tal Moute', 'Mafiosa', 'Caméléon', 'Niya'].map(loc), answerIndex: 0 },
    { type: 'guess-song', difficulty: 'easy', prompt: t3('Which title is a 2022 album by ElGrandeToto?', 'Quel titre est un album d’ElGrandeToto sorti en 2022 ?', 'شمن عنوان هو ألبوم ديال الگراندي طوطو ف 2022؟'), clues: [], options: ['Caméléon', 'Mgharba Tal Moute', 'Chocolat', 'Mafiosa'].map(loc), answerIndex: 0 },
  );

  // Same rules as server/src/services/questionGenerator.js
  const GEN = {
    pioneer: t3('Era: pioneers of the scene', 'Époque : pionniers de la scène', 'الجيل: الرواد ديال السين'),
    golden: t3('Era: the 2000s–2010s generation', 'Époque : la génération 2000–2010', 'الجيل: جيل 2000–2010'),
    'new-wave': t3('Era: the new wave', 'Époque : la nouvelle vague', 'الجيل: الموجة الجديدة'),
  };
  const names = artists.map((a) => a.name);
  const withDistractors = (answer, pool, n = 3) => [answer, ...pick(pool.filter((p) => p !== answer)).slice(0, n)];
  const releases = artists.flatMap((a) => a.tracks.map((tr) => ({ ...tr, artist: a })));
  const titles = [...new Set(releases.flatMap((r) => [r.title, r.album].filter(Boolean)))];
  for (const a of artists) {
    const others = names.filter((n) => n !== a.name);
    const profile = [
      a.city && t3(`City: ${a.city}`, `Ville : ${a.city}`, `المدينة: ${a.city}`),
      a.styles.length && t3(`Style: ${a.styles.join(', ')}`, `Style : ${a.styles.join(', ')}`, `الستيل: ${a.styles.join(', ')}`),
      GEN[a.generation],
    ].filter(Boolean);
    const explanation = t3(`It’s ${a.name}.`, `C’est ${a.name}.`, `هو ${a.name}.`);
    out.push({ type: 'guess-rapper', difficulty: a.featured ? 'easy' : 'medium', prompt: t3('Who matches this profile?', 'Qui correspond à ce profil ?', 'شكون كيجي فهاد البروفايل؟'), clues: profile, options: withDistractors(a.name, others).map(loc), answerIndex: 0, explanation });
    if (a.clues?.length) {
      out.push({ type: 'clues', difficulty: a.featured ? 'easy' : 'medium', prompt: t3('Who is it? Clues are revealed one by one.', 'C’est qui ? Les indices arrivent un par un.', 'شكون هو؟ الكلوز كيبانو وحدة بوحدة.'), clues: [...a.clues.map(loc), ...(a.clues.length < 3 ? [GEN[a.generation]] : [])], options: withDistractors(a.name, others).map(loc), answerIndex: 0, explanation });
    }
  }
  for (const r of releases) {
    const others = names.filter((n) => n !== r.artist.name);
    const yr = r.year ? ` (${r.year})` : '';
    out.push({ type: 'guess-rapper', difficulty: 'easy', prompt: t3(`Who released "${r.title}"${yr}?`, `Qui a sorti « ${r.title} »${yr} ?`, `شكون خرج «${r.title}»${yr}؟`), clues: [], options: withDistractors(r.artist.name, others).map(loc), answerIndex: 0 });
    const foreign = titles.filter((x) => !r.artist.tracks.some((tr) => tr.title === x || tr.album === x));
    if (foreign.length >= 2) {
      out.push({ type: 'guess-song', difficulty: 'medium', prompt: t3(`Which of these is a release by ${r.artist.name}?`, `Lequel de ces titres est de ${r.artist.name} ?`, `شمن وحدة فهادو ديال ${r.artist.name}؟`), clues: r.year ? [t3(`Released in ${r.year}`, `Sorti en ${r.year}`, `خرج ف ${r.year}`)] : [], options: withDistractors(r.title, foreign).map(loc), answerIndex: 0 });
    }
    if (r.year) {
      const years = pick([r.year - 2, r.year - 1, r.year + 1, r.year + 2]).slice(0, 3);
      out.push({ type: 'guess-song', difficulty: 'hard', prompt: t3(`In which year did ${r.artist.name} release "${r.title}"?`, `En quelle année ${r.artist.name} a sorti « ${r.title} » ?`, `فشمن عام خرج ${r.artist.name} «${r.title}»؟`), clues: [], options: [r.year, ...years].map((y) => loc(String(y))), answerIndex: 0 });
    }
  }
  return out.map((q, i) => ({ ...q, _id: `q${i}`, active: true }));
}
const questions = buildQuestions();
const questionById = new Map(questions.map((q) => [q._id, q]));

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
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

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

function summarize(s, progress, challengeMet = false) {
  return {
    sessionId: s.id, gameSlug: s.gameSlug, mode: s.mode, score: s.score, correct: s.correctCount, total: s.answers.length,
    maxStreak: s.maxStreak, xpEarned: s.xpEarned, challengeMet, progress,
    review: s.answers.map((a) => { const q = questionById.get(a.question); return { prompt: q.prompt, answer: q.options[q.answerIndex], correct: a.correct, points: a.points, timeMs: a.timeMs }; }),
  };
}

/* ---------- routes ---------- */
const questionCount = (type) => questions.filter((q) => q.type === type).length;

function listArtists(p) {
  const q = p.get('q')?.trim().toLowerCase();
  let list = artists.filter((a) =>
    (!q || [a.name, a.city, ...a.styles].some((v) => v?.toLowerCase().includes(q))) &&
    (!p.get('city') || a.city === p.get('city')) &&
    (!p.get('style') || a.styles.includes(p.get('style'))) &&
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
  if (Object.keys(fields).length) throw new LocalError(400, 'Validation failed', fields);
  for (const k of ['city', 'bio', 'avatarHue', 'favoriteArtist']) if (body[k] !== undefined) u[k] = body[k];
  write(PLAYER_KEY, u);
  return { user: publicPlayer(u) };
}

function route(method, path, body) {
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
  if (key === 'POST /play/daily/start') return startDaily();
  if (method === 'POST' && seg[0] === 'play' && seg[1] === 'sessions') {
    if (seg[3] === 'answer') return submitAnswer(seg[2], body || {});
    if (seg[3] === 'finish') return finishGame(seg[2]);
  }
  if (key === 'GET /artists') return listArtists(p);
  if (key === 'GET /artists/meta') {
    return { cities: [...new Set(artists.map((a) => a.city).filter(Boolean))].sort(), styles: [...new Set(artists.flatMap((a) => a.styles))].sort() };
  }
  if (method === 'GET' && seg[0] === 'artists' && seg[1]) {
    const a = artists.find((x) => x.slug === seg[1].toLowerCase());
    if (!a) throw new LocalError(404, 'Artist not found');
    const related = artists.filter((x) => x !== a && (x.generation === a.generation || x.styles.some((s) => a.styles.includes(s)))).slice(0, 4);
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

export async function localApi(path, { method = 'GET', body } = {}) {
  await new Promise((r) => setTimeout(r, 0)); // keep callers asynchronous, like a network call
  return structuredClone(route(method, path, body));
}
export { LocalError };
