import mongoose from 'mongoose';
import { I18n } from './i18n.js';

export const GAME_TYPES = ['guess-rapper', 'guess-song', 'complete-lyrics', 'clues', 'quiz'];

const gameSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: GAME_TYPES, required: true },
    title: { type: I18n, required: true },
    description: { type: I18n, required: true },
    icon: { type: String, default: 'Mic' },
    accent: { type: String, default: '#e11d2e' },
    covers: [{ type: String, trim: true }], // artist slugs whose photos illustrate the card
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
