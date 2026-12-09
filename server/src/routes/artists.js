import { Router } from 'express';
import { z } from 'zod';
import { Artist } from '../models/Artist.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';

const r = Router();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

r.get('/', validate({ query: z.object({
  q: z.string().trim().max(60).optional(),
  city: z.string().trim().max(60).optional(),
  style: z.string().trim().max(60).optional(),
  generation: z.enum(['pioneer', 'golden', 'new-wave']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', 'recent']).default('name'),
}) }), async (req, res) => {
  const { q, city, style, generation, featured, sort } = req.q;
  const filter = {};
  if (q) filter.$or = [{ name: { $regex: escape(q), $options: 'i' } }, { city: { $regex: escape(q), $options: 'i' } }, { styles: { $regex: escape(q), $options: 'i' } }];
  if (city) filter.city = city;
  if (style) filter.styles = style;
  if (generation) filter.generation = generation;
  if (featured) filter.featured = featured === 'true';
  const artists = await Artist.find(filter).sort(sort === 'recent' ? { createdAt: -1 } : { name: 1 }).lean();
  res.json({ artists });
});

r.get('/meta', async (_req, res) => {
  const [cities, styles] = await Promise.all([Artist.distinct('city'), Artist.distinct('styles')]);
  res.json({ cities: cities.filter(Boolean).sort(), styles: styles.filter(Boolean).sort() });
});

r.get('/:slug', async (req, res) => {
  const artist = await Artist.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!artist) throw notFound('Artist');
  const related = await Artist.find({ _id: { $ne: artist._id }, $or: [{ generation: artist.generation }, { styles: { $in: artist.styles } }] }).limit(4).select('name slug city styles palette imageUrl generation').lean();
  res.json({ artist, related });
});

export default r;
