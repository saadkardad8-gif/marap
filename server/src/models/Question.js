import mongoose from 'mongoose';
import { I18n } from './i18n.js';
import { QUESTION_TYPES } from './Game.js';

const questionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: QUESTION_TYPES, required: true, index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
    prompt: { type: I18n, required: true },
    // Lines shown before the options (clues, a lyric with a blank, track details...)
    clues: [{ type: I18n }],
    options: {
      type: [I18n],
      validate: { validator: (v) => v.length >= 2 && v.length <= 6, message: 'A question needs 2 to 6 options' },
    },
    answerIndex: { type: Number, required: true, min: 0 },
    explanation: { type: I18n, required: false },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', default: null },
    active: { type: Boolean, default: true },
    source: { type: String, enum: ['manual', 'generated'], default: 'manual' },
  },
  { timestamps: true }
);

questionSchema.pre('validate', function (next) {
  if (this.options && this.answerIndex >= this.options.length) this.invalidate('answerIndex', 'answerIndex is out of range');
  next();
});

export const Question = mongoose.model('Question', questionSchema);
