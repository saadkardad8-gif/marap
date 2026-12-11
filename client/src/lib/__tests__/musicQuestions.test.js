// Music question builders run on Deezer data; here they get a fixed fake library so results are checkable.
import { describe, expect, it } from 'vitest';
import { buildQuestions } from '../musicQuestions.js';
import { levelFromXp, rankInfo, levelProgress } from '../progression.js';

const artist = (slug, name) => ({ slug, name });
const lib = [
  { artist: artist('a', 'Alpha'), items: [{ id: 1, title: 'One', year: 2001 }, { id: 2, title: 'Two', year: 2005 }, { id: 3, title: 'Three', year: 2010 }] },
  { artist: artist('b', 'Bravo'), items: [{ id: 4, title: 'Four', year: 2002 }, { id: 5, title: 'Five', year: 2015 }] },
  { artist: artist('c', 'Charlie'), items: [{ id: 6, title: 'Six', year: 2003 }, { id: 7, title: 'Seven', year: 2018 }] },
  { artist: artist('d', 'Delta'), items: [{ id: 8, title: 'Eight', year: 2004 }, { id: 9, title: 'Nine', year: 2020 }] },
];

describe('music questions', () => {
  it('"who released it" points at the item’s real artist', () => {
    for (const q of buildQuestions('released', lib, 6)) {
      expect(q.options).toHaveLength(4);
      expect(q.options[q.answer]).toBe(q.artist.name);
      expect(new Set(q.options).size).toBe(4);
    }
  });

  it('"which came first" always marks the older release', () => {
    const qs = buildQuestions('first', lib, 6);
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) {
      const [x, y] = q.pair;
      expect(x.item.year).not.toBe(y.item.year);
      const older = x.item.year < y.item.year ? 0 : 1;
      expect(q.answer).toBe(older);
    }
  });

  it('never repeats a release inside one "which came first" round', () => {
    const ids = buildQuestions('first', lib, 4).flatMap((q) => q.pair.map((p) => p.item.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cover zoom offers "title · artist" options with the right one included', () => {
    for (const q of buildQuestions('zoom', lib, 5)) expect(q.options[q.answer]).toBe(`${q.item.title} · ${q.artist.name}`);
  });

  it('spreads rounds across artists (max two per artist)', () => {
    const qs = buildQuestions('released', lib, 8);
    const per = qs.reduce((m, q) => ({ ...m, [q.artist.slug]: (m[q.artist.slug] || 0) + 1 }), {});
    for (const n of Object.values(per)) expect(n).toBeLessThanOrEqual(2);
  });
});

describe('progression', () => {
  it('levels follow sqrt(xp / 50) + 1', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(200)).toBe(3);
  });

  it('ranks switch exactly at their thresholds', () => {
    expect(rankInfo(499).key).toBe('rookie');
    expect(rankInfo(500).key).toBe('underground');
    expect(rankInfo(12000).key).toBe('goat');
    expect(rankInfo(12000).next).toBeNull();
  });

  it('level progress stays between 0 and 1', () => {
    for (const xp of [0, 10, 50, 333, 5000]) { const p = levelProgress(xp).progress; expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(1); }
  });
});
