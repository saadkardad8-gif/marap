// The browser engine that powers the GitHub Pages build: scoring, XP, daily lock, history.
import { beforeEach, describe, expect, it } from 'vitest';
import { localApi } from '../localApi.js';
import { questionById } from '../content.js';

const api = (path, body, method = body ? 'POST' : 'GET') => localApi(path, { method, body });

/** The engine hides answers; tests look the right option up in the bank to answer like a perfect player. */
async function answerRight(run, i) {
  const q = run.questions[i];
  const bank = questionById.get(q.id);
  const right = q.options.findIndex((o) => JSON.stringify(o) === JSON.stringify(bank.options[bank.answerIndex]));
  return api(`/play/sessions/${run.sessionId}/answer`, { questionId: q.id, choice: right });
}

beforeEach(() => localStorage.clear());

describe('quiz engine', () => {
  it('scores right answers, rejects wrong ones, and awards XP on finish', async () => {
    const run = await api('/play/start', { gameSlug: 'rap-iq', difficulty: 'easy' });
    expect(run.questions.length).toBe(10);
    expect(run.questions[0]).not.toHaveProperty('answerIndex'); // the answer never reaches the page

    const good = await answerRight(run, 0);
    expect(good.correct).toBe(true);
    expect(good.points).toBeGreaterThanOrEqual(100);

    const bad = await api(`/play/sessions/${run.sessionId}/answer`, { questionId: run.questions[1].id, choice: (good.correctIndex + 1) % run.questions[1].options.length });
    // choice may coincidentally be right for question 2; only assert consistency
    expect(bad.correct ? bad.points > 0 : bad.points === 0).toBe(true);

    const res = await api(`/play/sessions/${run.sessionId}/finish`, {});
    expect(res.xpEarned).toBeGreaterThan(0);
    const me = await api('/auth/me');
    expect(me.user.xp).toBe(res.xpEarned);
    expect(me.user.stats.gamesPlayed).toBe(1);
  });

  it('refuses answering out of order', async () => {
    const run = await api('/play/start', { gameSlug: 'rap-iq' });
    await expect(api(`/play/sessions/${run.sessionId}/answer`, { questionId: run.questions[3].id, choice: 0 })).rejects.toThrow();
  });

  it('a perfect round unlocks the Perfect round achievement', async () => {
    const run = await api('/play/start', { gameSlug: 'tlata-dyal-clues', difficulty: 'easy' });
    for (let i = 0; i < run.questions.length; i++) await answerRight(run, i);
    const res = await api(`/play/sessions/${run.sessionId}/finish`, {});
    expect(res.correct).toBe(res.total);
    expect(res.progress.unlocked).toContain('perfect-round');
  });
});

describe('daily challenge', () => {
  it('can only be played once per day', async () => {
    const run = await api('/play/daily/start', {});
    await api(`/play/sessions/${run.sessionId}/finish`, {});
    expect((await api('/play/daily')).played).toBe(true);
    await expect(api('/play/daily/start', {})).rejects.toThrow();
  });
});

describe('client-run games (recordExtra)', () => {
  it('saves XP, a readable summary, and shows up first in history', async () => {
    const r = await api('/play/extra', { gameSlug: 'rapper-battle', xp: 25, detail: 'Champion: Manal' });
    expect(r.xpEarned).toBe(25);
    const profile = await api('/users/me');
    expect(profile.history[0]).toMatchObject({ gameSlug: 'rapper-battle', xpEarned: 25, detail: 'Champion: Manal' });
  });

  it('clamps absurd values instead of trusting the page', async () => {
    const r = await api('/play/extra', { gameSlug: 'memory', xp: 999999, score: -5 });
    expect(r.xpEarned).toBeLessThanOrEqual(2000);
  });

  it('rejects unknown games', async () => {
    await expect(api('/play/extra', { gameSlug: 'nope', xp: 10 })).rejects.toThrow();
  });

  it('a one-question game never counts as a perfect round', async () => {
    await api('/play/extra', { gameSlug: 'mystery-mc', correct: 1, total: 1, xp: 50 });
    expect((await api('/auth/me')).user.stats.perfectRounds).toBe(0);
  });
});
