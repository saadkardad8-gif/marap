import mongoose from 'mongoose';
// Localized text: English is required, French and Darija fall back to English.
export const I18n = new mongoose.Schema(
  { en: { type: String, required: true, trim: true }, fr: { type: String, trim: true, default: '' }, dr: { type: String, trim: true, default: '' } },
  { _id: false }
);
export const I18nOptional = new mongoose.Schema(
  { en: { type: String, trim: true, default: '' }, fr: { type: String, trim: true, default: '' }, dr: { type: String, trim: true, default: '' } },
  { _id: false }
);
