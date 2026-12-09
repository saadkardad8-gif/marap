import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    order: [Number], // shuffled option order shown to the player
    servedAt: Date,
    answered: { type: Boolean, default: false },
    choice: { type: Number, default: null },
    correct: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
    timeMs: { type: Number, default: null },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    gameSlug: { type: String, required: true, index: true },
    gameType: { type: String, required: true },
    mode: { type: String, enum: ['normal', 'daily', 'challenge'], default: 'normal' },
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', default: null },
    dailyDate: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'medium' },
    timePerQuestion: { type: Number, required: true },
    answers: [answerSchema],
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    maxStreak: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'finished'], default: 'active' },
    finishedAt: Date,
  },
  { timestamps: true }
);
sessionSchema.index({ status: 1, finishedAt: -1 });

export const GameSession = mongoose.model('GameSession', sessionSchema);
