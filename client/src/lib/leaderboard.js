// World leaderboard (Pages build). Every signed-in player publishes a small public card in the
// Firestore collection "leaderboard/{uid}" next to their private save "players/{uid}".
// - The card holds only public profile data (no history, no e-mail).
// - firestore.rules only accept a card whose XP and username match the owner's private save,
//   so a player can't post a score they didn't earn, and admins can ban a card.
// - Reading goes through Firestore's REST API: visitors don't download the Firebase SDK.
import { fromFirestore } from './artistsDb.js';
import { levelFromXp, rankFromXp } from './progression.js';
import { appCheckHeaders } from './firebaseApp.js';

const env = import.meta.env || {}; // undefined when imported from a Node script
const PROJECT = env.VITE_FIREBASE_PROJECT_ID;
const KEY = env.VITE_FIREBASE_API_KEY;
export const leaderboardEnabled = Boolean(PROJECT && KEY);

/** ISO-8601 week of a date, e.g. "2026-W50" (weeks start on Monday). */
export function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 864e5 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** XP earned during the given week, from the saved game history. Never more than the total XP. */
export function weekXpFrom(history, key, totalXp) {
  const sum = (history || []).reduce((s, h) => s + (h?.finishedAt && weekKey(new Date(h.finishedAt)) === key ? Math.max(0, h.xpEarned || 0) : 0), 0);
  return Math.min(Math.round(sum), Math.max(0, Math.round(totalXp) || 0));
}

const GOOGLE_PHOTO = /^https:\/\/lh3\.googleusercontent\.com\/[^\s"'<>]{1,400}$/;

/** The public card published for a player (pure; the rules check the same fields again). */
export function toEntry(player, history, now = new Date()) {
  const p = player || {};
  const xp = Math.max(0, Math.round(p.xp) || 0);
  const wk = weekKey(now);
  return {
    username: String(p.username || 'Joueur').slice(0, 24),
    city: String(p.city || '').slice(0, 40),
    bio: String(p.bio || '').slice(0, 160),
    avatarHue: Number(p.avatarHue) || 0,
    // Uploaded photos stay private (too heavy for a public list); Google pictures are shown.
    photo: GOOGLE_PHOTO.test(p.photo || '') ? p.photo : '',
    favoriteArtist: p.favoriteArtist || null,
    xp,
    weekKey: wk,
    weekXp: weekXpFrom(history, wk, xp),
    stats: {
      gamesPlayed: p.stats?.gamesPlayed || 0, answered: p.stats?.answered || 0, correct: p.stats?.correct || 0,
      perfectRounds: p.stats?.perfectRounds || 0, bestAnswerStreak: p.stats?.bestAnswerStreak || 0,
    },
    dailyStreak: p.dailyStreak?.count || 0,
    achievements: (p.achievements || []).map((a) => (typeof a === 'string' ? a : a?.key)).filter(Boolean).slice(0, 50),
    createdAt: String(p.createdAt || now.toISOString()).slice(0, 40),
  };
}

/** Ranks cards for a period ('all' or 'week'); adds position, level and rank. */
export function rankEntries(entries, period = 'all', key = weekKey()) {
  const score = (e) => (period === 'week' ? (e.weekKey === key ? e.weekXp : 0) : e.xp);
  return entries
    .filter((e) => e?.username && score(e) > 0)
    .sort((a, b) => score(b) - score(a) || a.username.localeCompare(b.username))
    .map((e, i) => ({ ...e, _id: e.uid, position: i + 1, periodXp: score(e), level: levelFromXp(e.xp), rank: rankFromXp(e.xp) }));
}

async function runQuery(structuredQuery) {
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(await appCheckHeaders()) }, body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  const rows = await res.json();
  return rows.filter((r) => r.document).map((r) => ({ uid: r.document.name.split('/').pop(), ...fromFirestore({ mapValue: { fields: r.document.fields } }) }));
}

/** Top players for a period, ranked. */
export async function fetchLeaderboard(period = 'all', limit = 50) {
  const key = weekKey();
  const q = { from: [{ collectionId: 'leaderboard' }], limit: period === 'week' ? 300 : limit };
  if (period === 'week') q.where = { fieldFilter: { field: { fieldPath: 'weekKey' }, op: 'EQUAL', value: { stringValue: key } } };
  else q.orderBy = [{ field: { fieldPath: 'xp' }, direction: 'DESCENDING' }];
  return rankEntries(await runQuery(q), period, key).slice(0, limit);
}

/** A player's public card by username (case-insensitive match on the stored name), or null. */
export async function fetchPublicPlayer(username) {
  const name = String(username || '').slice(0, 24);
  // Both queries at once: the card, and the ranking to know the player's position.
  const [rows, all] = await Promise.all([
    runQuery({ from: [{ collectionId: 'leaderboard' }], where: { fieldFilter: { field: { fieldPath: 'username' }, op: 'EQUAL', value: { stringValue: name } } }, limit: 1 }),
    fetchLeaderboard('all', 200).catch(() => []),
  ]);
  if (!rows[0]) return null;
  const position = all.find((e) => e.uid === rows[0].uid)?.position ?? null;
  return { ...rows[0], position };
}
