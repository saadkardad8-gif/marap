// Database artists: Firestore REST decoding and merging over the bundled catalog.
import { describe, expect, it } from 'vitest';
import { fromFirestore, mergeArtists } from '../artistsDb.js';
import { artists } from '../content.js';

describe('fromFirestore', () => {
  it('decodes nested Firestore REST values', () => {
    const v = { mapValue: { fields: {
      name: { stringValue: 'Stormy' }, deezerId: { integerValue: '3615211' }, featured: { booleanValue: true },
      styles: { arrayValue: { values: [{ stringValue: 'Trap' }] } }, bio: { mapValue: { fields: { en: { stringValue: 'x' } } } }, city: { nullValue: null },
    } } };
    expect(fromFirestore(v)).toEqual({ name: 'Stormy', deezerId: 3615211, featured: true, styles: ['Trap'], bio: { en: 'x' }, city: null });
  });
});

describe('mergeArtists', () => {
  it('falls back to the catalog when the database is empty or unreachable', () => {
    expect(mergeArtists(null)).toBe(artists);
    expect(mergeArtists([])).toBe(artists);
  });

  it('database values override catalog ones, and database-only artists are added', () => {
    const merged = mergeArtists([{ slug: 'stormy', name: 'Stormy', city: 'Casablanca' }, { slug: 'new-mc', name: 'New MC', generation: 'new-wave' }]);
    expect(merged.find((a) => a.slug === 'stormy').city).toBe('Casablanca');
    expect(merged.find((a) => a.slug === 'stormy').deezerId).toBe(3615211); // kept from the catalog
    expect(merged.find((a) => a.slug === 'new-mc')?.name).toBe('New MC');
    expect(merged.length).toBe(artists.length + 1);
  });

  it('ignores malformed database rows', () => {
    expect(mergeArtists([{ slug: 'x' }, { name: 'no slug' }]).length).toBe(artists.length);
  });
});
