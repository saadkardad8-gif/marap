// Merging a device's guest progress into a Google account must never lose or double-count progress.
import { describe, expect, it } from 'vitest';
import { mergeProgress, usernameFrom } from '../cloudSync.js';

const stats = (n) => ({ gamesPlayed: n, answered: n * 10, correct: n * 5, perfectRounds: 0, bestAnswerStreak: n, fastAnswers: 0, dailiesPlayed: 0, challengesPlayed: 0 });
const google = { uid: 'u1', name: 'Saad Kardad', email: 'x@y.z' };

describe('mergeProgress', () => {
  it('first sign-in with no cloud save uploads the device progress and names the player', () => {
    const { player } = mergeProgress({ local: { username: 'Joueur', xp: 120, stats: stats(2) }, localHistory: [], cloud: null, uid: 'u1', google });
    expect(player.xp).toBe(120);
    expect(player.username).toBe('Saad_Kardad');
    expect(player.linkedUid).toBe('u1');
  });

  it('guest progress is added to an existing account once', () => {
    const cloud = { username: 'Saad', xp: 1000, stats: stats(10), achievements: [{ key: 'first-blood' }], history: [{ finishedAt: '2026-12-01' }] };
    const { player, history } = mergeProgress({ local: { xp: 50, stats: stats(1), achievements: [{ key: 'speedster' }] }, localHistory: [{ finishedAt: '2026-12-10' }], cloud, uid: 'u1', google });
    expect(player.xp).toBe(1050);
    expect(player.stats.gamesPlayed).toBe(11);
    expect(player.stats.bestAnswerStreak).toBe(10);
    expect(player.achievements.map((a) => a.key).sort()).toEqual(['first-blood', 'speedster']);
    expect(history[0].finishedAt).toBe('2026-12-10'); // newest first
  });

  it('a device already linked to the account takes the cloud as truth (no double counting)', () => {
    const cloud = { username: 'Saad', xp: 1000, stats: stats(10), history: [] };
    const { player } = mergeProgress({ local: { linkedUid: 'u1', xp: 1000, stats: stats(10) }, localHistory: [], cloud, uid: 'u1', google });
    expect(player.xp).toBe(1000);
  });
});

describe('usernameFrom', () => {
  it('keeps only allowed characters and drops accents', () => {
    expect(usernameFrom('Élodie Ben Saïd')).toBe('Elodie_Ben_Said');
    expect(usernameFrom('', 'rap.fan@gmail.com')).toBe('rap.fan'); // dots are allowed in usernames
    expect(usernameFrom('عمر')).toBe('Joueur');
  });
});
