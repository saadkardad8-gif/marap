import mongoose from 'mongoose';
import { I18n } from './i18n.js';

export const QUESTION_TYPES = ['guess-rapper', 'guess-song', 'complete-lyrics', 'clues', 'quiz'];
// Client-run games (tier list, battle, Mystery MC, arcade modes) have no question bank of their own.
export const GAME_TYPES = [...QUESTION_TYPES, 'battle', 'ranking', 'mystery', 'arcade'];
export const GAME_CATEGORIES = ['pictures', 'quizzes', 'battles', 'hardcore'];

const gameSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: GAME_TYPES, required: true },
    title: { type: I18n, required: true },
    description: { type: I18n, required: true },
    icon: { type: String, default: 'Mic' },
    accent: { type: String, default: '#e11d2e' },
    covers: [{ type: String, trim: true }], // artist slugs whose photos illustrate the card
    category: { type: String, enum: GAME_CATEGORIES, default: 'quizzes' },
    path: { type: String, trim: true, default: '' }, // client route for games that don't use the question engine
    badge: { type: String, trim: true, default: '' },
    tags: [{ type: I18n }],
    questionsPerRound: { type: Number, default: 10, min: 3, max: 30 },
    timePerQuestion: { type: Number, default: 15, min: 5, max: 60 },
    active: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    plays: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Game = mongoose.model('Game', gameSchema);
