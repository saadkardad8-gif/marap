import mongoose from 'mongoose';
import { I18n } from './i18n.js';

const trackSchema = new mongoose.Schema(
  { title: { type: String, required: true, trim: true }, year: { type: Number, min: 1980, max: 2100 }, album: { type: String, trim: true, default: '' } },
  { _id: true }
);

const artistSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    city: { type: String, trim: true, default: '' },
    styles: [{ type: String, trim: true }],
    generation: { type: String, enum: ['pioneer', 'golden', 'new-wave'], default: 'new-wave' },
    bio: { type: I18n, required: true },
    tracks: [trackSchema],
    imageUrl: { type: String, trim: true, default: '' },
    deezerId: { type: Number, default: null }, // used to fetch a 30 s official preview of the artist's top track
    spotifyId: { type: String, trim: true, default: '' }, // shows Spotify's official artist player on the artist page
    imagePosition: { type: String, trim: true, default: '50% 30%' },
    imageCredit: { author: String, license: String, licenseUrl: String, source: String },
    palette: { type: [String], default: ['#e11d2e', '#0f7b3e'] },
    featured: { type: Boolean, default: false },
    clues: [{ type: String, trim: true }],
  },
  { timestamps: true }
);
artistSchema.index({ name: 'text', city: 'text', styles: 'text' });

export const Artist = mongoose.model('Artist', artistSchema);
