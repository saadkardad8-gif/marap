import { Artist } from '../models/Artist.js';
import { Question } from '../models/Question.js';
import { shuffle } from '../utils/dates.js';

const t = (en, fr, dr) => ({ en, fr: fr ?? en, dr: dr ?? en });
const GEN = {
  pioneer: t('Era: pioneers of the scene', 'Époque : pionniers de la scène', 'الجيل: الرواد ديال السين'),
  golden: t('Era: the 2000s–2010s generation', 'Époque : la génération 2000–2010', 'الجيل: جيل 2000–2010'),
  'new-wave': t('Era: the new wave', 'Époque : la nouvelle vague', 'الجيل: الموجة الجديدة'),
};
const name = (a) => t(a.name);

/** Build options with the right answer first; the engine shuffles them per player. */
const withDistractors = (answer, pool, n = 3) => [answer, ...shuffle(pool.filter((p) => p !== answer)).slice(0, n)];

/**
 * Rebuilds the auto-generated questions from the artist catalog.
 * Manual questions are never touched.
 */
export async function regenerateQuestions() {
  const artists = await Artist.find().lean();
  if (artists.length < 4) return { created: 0, reason: 'Need at least 4 artists' };
  const names = artists.map((a) => a.name);
  const releases = artists.flatMap((a) => a.tracks.map((tr) => ({ ...tr, artist: a })));
  const titles = [...new Set(releases.flatMap((r) => [r.title, r.album].filter(Boolean)))];
  const docs = [];

  for (const a of artists) {
    const others = names.filter((n) => n !== a.name);
    const opts = withDistractors(a.name, others).map((n) => t(n));
    const profile = [
      a.city && t(`City: ${a.city}`, `Ville : ${a.city}`, `المدينة: ${a.city}`),
      a.styles.length && t(`Style: ${a.styles.join(', ')}`, `Style : ${a.styles.join(', ')}`, `الستيل: ${a.styles.join(', ')}`),
      GEN[a.generation],
    ].filter(Boolean);

    docs.push({
      type: 'guess-rapper', difficulty: a.featured ? 'easy' : 'medium', artist: a._id, source: 'generated',
      prompt: t('Who matches this profile?', 'Qui correspond à ce profil ?', 'شكون كيجي فهاد البروفايل؟'),
      clues: profile, options: opts, answerIndex: 0,
      explanation: t(`It’s ${a.name}.`, `C’est ${a.name}.`, `هو ${a.name}.`),
    });

    if (a.clues?.length) {
      docs.push({
        type: 'clues', difficulty: a.featured ? 'easy' : 'medium', artist: a._id, source: 'generated',
        prompt: t('Who is it? Clues are revealed one by one.', 'C’est qui ? Les indices arrivent un par un.', 'شكون هو؟ الكلوز كيبانو وحدة بوحدة.'),
        clues: [...a.clues.map((c) => t(c)), ...(a.clues.length < 3 ? [GEN[a.generation]] : [])],
        options: withDistractors(a.name, others).map((n) => t(n)), answerIndex: 0,
        explanation: t(`It’s ${a.name}.`, `C’est ${a.name}.`, `هو ${a.name}.`),
      });
    }
  }

  for (const r of releases) {
    const others = names.filter((n) => n !== r.artist.name);
    const yr = r.year ? ` (${r.year})` : '';
    docs.push({
      type: 'guess-rapper', difficulty: 'easy', artist: r.artist._id, source: 'generated',
      prompt: t(`Who released "${r.title}"${yr}?`, `Qui a sorti « ${r.title} »${yr} ?`, `شكون خرج «${r.title}»${yr}؟`),
      clues: [], options: withDistractors(r.artist.name, others).map((n) => t(n)), answerIndex: 0,
    });
    const foreign = titles.filter((x) => !r.artist.tracks.some((tr) => tr.title === x || tr.album === x));
    if (foreign.length >= 2) {
      docs.push({
        type: 'guess-song', difficulty: 'medium', artist: r.artist._id, source: 'generated',
        prompt: t(`Which of these is a release by ${r.artist.name}?`, `Lequel de ces titres est de ${r.artist.name} ?`, `شمن وحدة فهادو ديال ${r.artist.name}؟`),
        clues: r.year ? [t(`Released in ${r.year}`, `Sorti en ${r.year}`, `خرج ف ${r.year}`)] : [],
        options: withDistractors(r.title, foreign).map((n) => t(n)), answerIndex: 0,
      });
    }
    if (r.year) {
      const years = shuffle([r.year - 2, r.year - 1, r.year + 1, r.year + 2]).slice(0, 3);
      docs.push({
        type: 'guess-song', difficulty: 'hard', artist: r.artist._id, source: 'generated',
        prompt: t(`In which year did ${r.artist.name} release "${r.title}"?`, `En quelle année ${r.artist.name} a sorti « ${r.title} » ?`, `فشمن عام خرج ${r.artist.name} «${r.title}»؟`),
        clues: [], options: [r.year, ...years].map((y) => t(String(y))), answerIndex: 0,
      });
    }
  }

  await Question.deleteMany({ source: 'generated' });
  await Question.insertMany(docs);
  return { created: docs.length };
}
