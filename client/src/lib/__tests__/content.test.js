// The question bank is generated from the catalog: these checks catch a broken catalog entry
// (wrong answer index, duplicate options, missing translation) before it reaches players.
import { describe, expect, it } from 'vitest';
import { arcadePool, artists, dailyBattle, dailyMystery, games, questions, trueFalsePool, yearPool } from '../content.js';

const LANGS = ['en', 'fr', 'dr'];
const text = (v) => (typeof v === 'string' ? v : v?.en);

describe('game catalog', () => {
  it('has unique slugs and every locked game is only a card', () => {
    const slugs = games.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const g of games.filter((x) => x.soon)) {
      expect(g.path, g.slug).toBeUndefined();
      expect(g.title.fr && g.description.dr, g.slug).toBeTruthy();
    }
  });
  it('lists the new playable games and their sections', () => {
    for (const slug of ['ep-battle', 'image-reveal']) expect(games.find((g) => g.slug === slug)?.path, slug).toBe('/' + slug);
    const cats = new Set(games.map((g) => g.category));
    for (const c of ['pictures', 'quizzes', 'battles', 'hardcore']) expect(cats.has(c), c).toBe(true);
    expect(games.length).toBeGreaterThanOrEqual(28);
  });
});

describe('question bank', () => {
  it('has a healthy number of questions for every engine game', () => {
    for (const g of games.filter((x) => !x.path && !x.soon)) {
      const n = questions.filter((q) => q.type === g.type).length;
      expect(n, g.slug).toBeGreaterThanOrEqual(g.questionsPerRound);
    }
  });

  it('every question has a valid answer and distinct options', () => {
    for (const q of questions) {
      expect(q.options.length, q._id).toBeGreaterThanOrEqual(2);
      expect(q.answerIndex, q._id).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex, q._id).toBeLessThan(q.options.length);
      const opts = q.options.map(text);
      expect(new Set(opts).size, `${q._id} options: ${opts.join(' | ')}`).toBe(opts.length);
    }
  });

  it('every question is written in the three languages', () => {
    for (const q of questions) for (const l of LANGS) expect(q.prompt[l], `${q._id}.${l}`).toBeTruthy();
  });

  it('question ids are unique', () => {
    expect(new Set(questions.map((q) => q._id)).size).toBe(questions.length);
  });
});

describe('catalog', () => {
  it('game slugs are unique and every game is translated', () => {
    expect(new Set(games.map((g) => g.slug)).size).toBe(games.length);
    for (const g of games) for (const l of LANGS) { expect(g.title[l], `${g.slug}.title.${l}`).toBeTruthy(); expect(g.description[l], `${g.slug}.desc.${l}`).toBeTruthy(); }
  });

  it('game covers point at artists that have a photo', () => {
    const withPhoto = new Set(artists.filter((a) => a.imageUrl).map((a) => a.slug));
    for (const g of games) for (const c of g.covers ?? []) expect(withPhoto.has(c), `${g.slug} cover ${c}`).toBe(true);
  });

  it('artist slugs are unique', () => {
    expect(new Set(artists.map((a) => a.slug)).size).toBe(artists.length);
  });
});

describe('arcade pools', () => {
  it('true/false statements have exactly two options and a valid answer', () => {
    const pool = trueFalsePool();
    expect(pool.length).toBeGreaterThan(20);
    for (const q of pool) { expect(q.options).toHaveLength(2); expect([0, 1]).toContain(q.answerIndex); expect(q.statement).toBeTruthy(); }
  });

  it('guess-the-year questions contain the right year exactly once', () => {
    for (const q of yearPool()) {
      const years = q.options.map(text);
      expect(new Set(years).size).toBe(4);
      expect(years[q.answerIndex]).toMatch(/^\d{4}$/);
    }
  });

  it('difficulty filters only return matching questions', () => {
    for (const q of arcadePool(['hard'])) expect(q.difficulty).toBe('hard');
  });
});

describe('daily content', () => {
  it('Mystery MC is the same rapper for everyone on a given day', () => {
    expect(dailyMystery('2026-12-11').slug).toBe(dailyMystery('2026-12-11').slug);
  });

  it('Mystery MC changes across days', () => {
    const picks = new Set(Array.from({ length: 20 }, (_, i) => dailyMystery(`2026-12-${String(i + 1).padStart(2, '0')}`).slug));
    expect(picks.size).toBeGreaterThan(3);
  });

  it("today's battle opposes two different artists, stable for the day", () => {
    const [a, b] = dailyBattle('2026-12-11');
    expect(a.slug).not.toBe(b.slug);
    expect(dailyBattle('2026-12-11').map((x) => x.slug)).toEqual([a.slug, b.slug]);
  });
});
