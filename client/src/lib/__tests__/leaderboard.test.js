// World leaderboard: ISO weeks, weekly XP, the public card and ranking.
import { describe, expect, it } from 'vitest';
import { rankEntries, toEntry, weekKey, weekXpFrom } from '../leaderboard.js';

describe('weekKey', () => {
  it('follows ISO-8601 weeks', () => {
    expect(weekKey(new Date('2026-12-11T12:00:00Z'))).toBe('2026-W50');
    expect(weekKey(new Date('2021-01-03T12:00:00Z'))).toBe('2020-W53'); // Sunday still in the last week of 2020
    expect(weekKey(new Date('2024-12-30T12:00:00Z'))).toBe('2025-W01');
  });
});

describe('weekXpFrom', () => {
  const key = '2026-W50';
  const history = [
    { xpEarned: 120, finishedAt: '2026-12-10T10:00:00Z' },
    { xpEarned: 80, finishedAt: '2026-12-11T10:00:00Z' },
    { xpEarned: 500, finishedAt: '2026-12-01T10:00:00Z' }, // previous week
    { xpEarned: -5, finishedAt: '2026-12-11T11:00:00Z' },
  ];
  it('sums this week only and never exceeds the total', () => {
    expect(weekXpFrom(history, key, 10000)).toBe(200);
    expect(weekXpFrom(history, key, 150)).toBe(150);
    expect(weekXpFrom(null, key, 100)).toBe(0);
  });
});

describe('toEntry', () => {
  it('keeps only public fields and safe photos', () => {
    const e = toEntry({ username: 'rap.fan', xp: 1234.4, city: 'Rabat', photo: 'data:image/webp;base64,AAAA', email: 'x@y.z', dailyResults: { a: 1 },
      achievements: [{ key: 'first-blood', unlockedAt: 'x' }, 'xp-1000'], stats: { gamesPlayed: 3, fastAnswers: 9 }, dailyStreak: { count: 2 } }, [], new Date('2026-12-11T12:00:00Z'));
    expect(e).toMatchObject({ username: 'rap.fan', xp: 1234, photo: '', weekKey: '2026-W50', weekXp: 0, dailyStreak: 2, achievements: ['first-blood', 'xp-1000'] });
    expect(e).not.toHaveProperty('email');
    expect(e).not.toHaveProperty('dailyResults');
    expect(e.stats).not.toHaveProperty('fastAnswers');
    expect(toEntry({ photo: 'https://lh3.googleusercontent.com/a/abc=s96-c' }, []).photo).toBe('https://lh3.googleusercontent.com/a/abc=s96-c');
  });
});

describe('rankEntries', () => {
  const entries = [
    { uid: 'a', username: 'b-player', xp: 500, weekKey: '2026-W50', weekXp: 50 },
    { uid: 'b', username: 'a-player', xp: 500, weekKey: '2026-W49', weekXp: 400 },
    { uid: 'c', username: 'top', xp: 900, weekKey: '2026-W50', weekXp: 10 },
    { uid: 'd', username: 'zero', xp: 0, weekKey: '2026-W50', weekXp: 0 },
  ];
  it('ranks all-time by XP with a stable tie-break and hides empty players', () => {
    expect(rankEntries(entries, 'all').map((e) => [e.position, e.username])).toEqual([[1, 'top'], [2, 'a-player'], [3, 'b-player']]);
  });
  it('ranks the week by this week XP only', () => {
    expect(rankEntries(entries, 'week', '2026-W50').map((e) => [e.username, e.periodXp])).toEqual([['b-player', 50], ['top', 10]]);
  });
});
