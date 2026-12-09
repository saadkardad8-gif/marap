import mongoose from 'mongoose';
import { I18n } from './i18n.js';

const challengeSchema = new mongoose.Schema(
  {
    title: { type: I18n, required: true },
    description: { type: I18n, required: true },
    gameSlug: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    targetScore: { type: Number, default: 0, min: 0 },
    bonusXp: { type: Number, default: 100, min: 0, max: 5000 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Challenge = mongoose.model('Challenge', challengeSchema);
