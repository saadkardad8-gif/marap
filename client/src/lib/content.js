// Game content shared by the browser engine (localApi.js) and the client-only games
// (tier list, battles, Mystery MC, arcade modes). Built from the same catalog as the server.
import { rosterArtists } from './roster.js';
import { buildRosterQuestions } from './rosterQuestions.js';
import { artists as rawArtists, games as rawGames, bars, quiz, groups, yearFacts } from '../../../server/src/data/catalog.js';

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
const baseArtists = rawArtists.map((a) => ({ ...a, _id: a.slug, imageUrl: a.imageUrl || '', createdAt: BUILT_AT.toISOString() }));
const taken = new Set(baseArtists.map((a) => a.slug));
// Roster rappers imported from Deezer (name, photo, releases). The hand-written profiles above keep priority.
const artists = [...baseArtists, ...rosterArtists.filter((a) => !taken.has(a.slug)).map((a) => ({ ...a, _id: a.slug, createdAt: BUILT_AT.toISOString() }))];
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
  for (const a of baseArtists) { // profile and clue questions need the hand-written fields, roster entries have none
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
  out.push(...buildRosterQuestions(artists.filter((a) => a.roster), rand));
  return out.map((q, i) => ({ ...q, _id: `q${i}`, active: true }));
}
const questions = buildQuestions();
const questionById = new Map(questions.map((q) => [q._id, q]));

/* ---------- pools for the client-run games ---------- */
const groupSet = new Set(groups);
const isGroup = (a) => groupSet.has(a.slug);
const TRUE = t3('True', 'Vrai', 'صحيح');
const FALSE = t3('False', 'Faux', 'غلط');

/** True/False: each multiple-choice question becomes "question → this answer?", half of them wrong. */
function trueFalsePool(rand = Math.random) {
  return shuffle(questions.filter((q) => q.type !== 'clues'), rand).map((q, i) => {
    const truthy = rand() < 0.5;
    const wrong = q.options.filter((_, k) => k !== q.answerIndex);
    const shown = truthy ? q.options[q.answerIndex] : wrong[Math.floor(rand() * wrong.length)];
    return {
      id: `tf${i}-${q._id}`, type: 'true-false', difficulty: q.difficulty, prompt: q.prompt,
      clues: q.type === 'complete-lyrics' ? q.clues : [], statement: shown, options: [TRUE, FALSE], answerIndex: truthy ? 0 : 1,
      explanation: q.explanation ?? null, answer: q.options[q.answerIndex],
    };
  });
}

/** Guess the Year: dated facts with four nearby years. */
function yearPool(rand = Math.random) {
  return shuffle(yearFacts, rand).map(([fact, year], i) => {
    const near = shuffle([-3, -2, -1, 1, 2, 3], rand).slice(0, 3).map((d) => year + d);
    const opts = shuffle([year, ...near], rand);
    return { id: `yr${i}`, type: 'year', difficulty: 'medium', prompt: t3('In which year?', 'En quelle année ?', 'فشمن عام؟'), statement: fact, clues: [], options: opts.map((y) => t3(String(y))), answerIndex: opts.indexOf(year) };
  });
}

/** Question bank for the hardcore modes, optionally limited to some difficulties. */
const arcadePool = (difficulties, rand = Math.random) =>
  shuffle(questions.filter((q) => !difficulties || difficulties.includes(q.difficulty)), rand)
    .map((q) => ({ ...q, id: q._id }));

/** Same rapper for everyone on a given (Morocco) day. */
const dailyMystery = (date = moroccoDate()) => baseArtists[Math.floor(seededRandom(`mystery-${date}`)() * baseArtists.length)];

/** Today's head-to-head on the home page: two different artists, the same for everyone. */
function dailyBattle(date = moroccoDate()) {
  const [a, b] = shuffle(artists, seededRandom(`battle-${date}`));
  return [a, b];
}

export {
  moroccoDate, previousDate, seededRandom, shuffle, t3, artists, games, questions, questionById,
  isGroup, trueFalsePool, yearPool, arcadePool, dailyMystery, dailyBattle,
};
