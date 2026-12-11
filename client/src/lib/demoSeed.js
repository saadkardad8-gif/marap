// Creates or refreshes the demo accounts (see accounts.js) through the public Firebase APIs, signed in
// as each demo account, so the Firestore rules apply exactly as for a real player. Used by the admin
// dashboard and by scripts/seed-demo-accounts.mjs.
import { DEMO_ACCOUNTS, DEMO_PASSWORD, usernameToEmail } from './accounts.js';
import { toEntry } from './leaderboard.js';

const AUTH = 'https://identitytoolkit.googleapis.com/v1';

export async function seedDemoAccounts({ apiKey: KEY, projectId: PROJECT }, onProgress = () => {}) {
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
  
  // Plain JS -> Firestore REST values.
  const enc = (v) => (v === null ? { nullValue: null }
    : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
    : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } }
    : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
    : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) });
  const fields = (o) => enc(o).mapValue.fields;

  function player(d) {
    const games = Math.max(1, Math.round(d.xp / 90));
    const correct = Math.round(games * 6.5);
    const at = new Date().toISOString();
    return {
      username: d.username, city: d.city, bio: d.bio, avatarHue: d.avatarHue, favoriteArtist: d.favoriteArtist, photo: '', xp: d.xp,
      stats: { gamesPlayed: games, answered: games * 10, correct, perfectRounds: Math.floor(games / 8),
        bestAnswerStreak: Math.min(40, 5 + Math.floor(games / 3)), fastAnswers: Math.floor(correct / 4), dailiesPlayed: Math.floor(games / 5), challengesPlayed: 0 },
      dailyStreak: { count: 0, lastDate: '' },
      achievements: ['first-blood', ...(d.xp >= 1000 ? ['xp-1000'] : [])].map((key) => ({ key, unlockedAt: at })),
      dailyResults: {}, history: [], createdAt: at,
    };
  }

  const done = [];
  for (const d of DEMO_ACCOUNTS) {
    const a = await account(d.username);
    await post(`${AUTH}/accounts:update?key=${KEY}`, { idToken: a.idToken, displayName: d.username, returnSecureToken: false });
    const doc = (col) => `projects/${PROJECT}/databases/(default)/documents/${col}/${a.localId}`;
    const stamp = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    const p = player(d);
    // Two commits: the leaderboard rule reads the saved player to check the card matches it.
    await post(`${DB}:commit?key=${KEY}`, { writes: [{ update: { name: doc('players'), fields: fields(p) }, updateTransforms: stamp }] }, a.idToken);
    await post(`${DB}:commit?key=${KEY}`, { writes: [{ update: { name: doc('leaderboard'), fields: fields(toEntry(p, [])) }, updateTransforms: stamp }] }, a.idToken);
    const row = { username: d.username, xp: d.xp, created: a.created };
    done.push(row);
    onProgress(row);
  }
  return done;
}
