// Creates the demo accounts listed in client/src/lib/accounts.js and their player documents.
// It goes through the same public APIs as the site (Firebase Auth + Firestore REST with each demo
// account's own token), so the Firestore security rules apply exactly as for a real player.
// Safe to run again: existing accounts are signed in and their profile is refreshed.
//
//   node scripts/seed-demo-accounts.mjs
import { readFileSync } from 'node:fs';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, usernameToEmail } from '../client/src/lib/accounts.js';

const env = Object.fromEntries(readFileSync(new URL('../client/.env.pages', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)));
const KEY = env.VITE_FIREBASE_API_KEY;
const PROJECT = env.VITE_FIREBASE_PROJECT_ID;
const AUTH = 'https://identitytoolkit.googleapis.com/v1';
const DB = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

async function post(url, body, token) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || res.statusText);
  return json;
}

async function account(username) {
  const creds = { email: usernameToEmail(username), password: DEMO_PASSWORD, returnSecureToken: true };
  try { return { ...(await post(`${AUTH}/accounts:signUp?key=${KEY}`, creds)), created: true }; }
  catch (e) { if (e.message !== 'EMAIL_EXISTS') throw e; }
  return { ...(await post(`${AUTH}/accounts:signInWithPassword?key=${KEY}`, creds)), created: false };
}

const str = (v) => ({ stringValue: v });
const int = (v) => ({ integerValue: String(v) });
const map = (o) => ({ mapValue: { fields: o } });

function playerDoc(d) {
  const games = Math.max(1, Math.round(d.xp / 90));
  const correct = Math.round(games * 6.5);
  return {
    username: str(d.username), city: str(d.city), bio: str(d.bio), avatarHue: int(d.avatarHue),
    favoriteArtist: str(d.favoriteArtist), photo: str(''), xp: int(d.xp),
    stats: map({ gamesPlayed: int(games), answered: int(games * 10), correct: int(correct), perfectRounds: int(Math.floor(games / 8)),
      bestAnswerStreak: int(Math.min(40, 5 + Math.floor(games / 3))), fastAnswers: int(Math.floor(correct / 4)), dailiesPlayed: int(Math.floor(games / 5)), challengesPlayed: int(0) }),
    dailyStreak: map({ count: int(0), lastDate: str('') }),
    achievements: { arrayValue: { values: ['first-blood', ...(d.xp >= 1000 ? ['xp-1000'] : [])].map(str) } },
    dailyResults: map({}), history: { arrayValue: {} },
    createdAt: str(new Date().toISOString()),
  };
}

for (const d of DEMO_ACCOUNTS) {
  const a = await account(d.username);
  await post(`${AUTH}/accounts:update?key=${KEY}`, { idToken: a.idToken, displayName: d.username, returnSecureToken: false });
  const name = `projects/${PROJECT}/databases/(default)/documents/players/${a.localId}`;
  await post(`${DB}:commit?key=${KEY}`, {
    writes: [{ update: { name, fields: playerDoc(d) }, updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }] }],
  }, a.idToken);
  console.log(`${a.created ? 'created' : 'updated'}  ${d.username.padEnd(12)} ${d.xp} XP`);
}
