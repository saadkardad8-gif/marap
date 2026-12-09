import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Artist } from '../models/Artist.js';
import { Game } from '../models/Game.js';
import { Question } from '../models/Question.js';
import { Challenge } from '../models/Challenge.js';
import { User } from '../models/User.js';
import { Post } from '../models/Post.js';
import { GameSession } from '../models/GameSession.js';
import { artists, games, bars, quiz, challenges } from './catalog.js';
import { regenerateQuestions } from '../services/questionGenerator.js';

const t = (v) => (typeof v === 'string' ? { en: v, fr: v, dr: v } : v);

function manualQuestions() {
  const lyrics = bars.map(([bar, options, en, fr, dr, difficulty]) => ({
    type: 'complete-lyrics', difficulty, source: 'manual',
    prompt: { en: 'Finish the bar', fr: 'Complète la rime', dr: 'كمّل البار' },
    clues: [t(bar)],
    options: options.map(t),
    answerIndex: 0,
    explanation: { en, fr, dr },
  }));
  const quizQs = quiz.map(([prompt, options, answerIndex, difficulty]) => ({
    type: 'quiz', difficulty, source: 'manual', prompt, clues: [], options: options.map(t), answerIndex,
  }));
  const songs = [
    {
      type: 'guess-song', difficulty: 'medium', source: 'manual',
      prompt: { en: 'Which release title means "Moroccans until death"?', fr: 'Quel titre veut dire « Marocains jusqu’à la mort » ?', dr: 'شمن عنوان كيعني «مغاربة حتى للموت»؟' },
      clues: [], options: ['Mgharba Tal Moute', 'Mafiosa', 'Caméléon', 'Niya'].map(t), answerIndex: 0,
    },
    {
      type: 'guess-song', difficulty: 'easy', source: 'manual',
      prompt: { en: 'Which title is a 2022 album by ElGrandeToto?', fr: 'Quel titre est un album d’ElGrandeToto sorti en 2022 ?', dr: 'شمن عنوان هو ألبوم ديال الگراندي طوطو ف 2022؟' },
      clues: [], options: ['Caméléon', 'Mgharba Tal Moute', 'Chocolat', 'Mafiosa'].map(t), answerIndex: 0,
    },
  ];
  return [...lyrics, ...quizQs, ...songs];
}

export async function seedDatabase({ force = false } = {}) {
  const hasData = await Game.estimatedDocumentCount();
  if (hasData && !force) return false;
  console.log('[seed] seeding database…');
  await Promise.all([Artist, Game, Question, Challenge, Post, GameSession].map((M) => M.deleteMany({})));
  // Old demo accounts from earlier versions are removed; real accounts are kept.
  await User.deleteMany({ email: { $regex: /@demo.marap.local$/ } });

  await Artist.insertMany(artists);
  await Game.insertMany(games);
  await Question.insertMany(manualQuestions());
  const gen = await regenerateQuestions();
  await Challenge.insertMany(challenges());

  let admin = await User.findOne({ email: env.adminEmail.toLowerCase() });
  if (!admin) {
    admin = new User({ username: 'admin', email: env.adminEmail, role: 'admin', city: 'Rabat' });
    await admin.setPassword(env.adminPassword);
    await admin.save();
  }

  console.log(`[seed] ${artists.length} artists, ${games.length} games, ${await Question.countDocuments()} questions (${gen.created} generated), admin: ${env.adminEmail}`);
  return true;
}

// `npm run seed` — wipes catalog data and reseeds.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await connectDB();
  await seedDatabase({ force: process.argv.includes('--force') });
  await disconnectDB();
}
