import { isSafePhoto } from './photo.js';
import { normalizeUsername, usernameToEmail } from './accounts.js';
import { toEntry } from './leaderboard.js';
import { describeDevice } from './device.js';
import { firebaseApp } from './firebaseApp.js';
import { activeSlot, removeAccount, upsertAccount } from './accountSlots.js';
// Google sign-in and cloud save for the GitHub Pages build, through Firebase.
//
// Security model:
// - Sign-in happens on Google's own page/popup: the site never sees a password.
// - Firebase only accepts sign-ins from the authorized domains set in the Firebase console
//   (localhost and the GitHub Pages domain), so the config below can't be reused elsewhere.
// - Firestore security rules (firestore.rules) let a signed-in player read and write only
//   their own document, with type and size checks on every field.
// - The web config is public by design (it identifies the project, it is not a secret).
//
// Firebase is loaded lazily, only when a visitor signs in or was already signed in,
// so guests don't download it.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.projectId);
const SIGNED_IN_HINT = 'marap_google'; // set while a Google session exists, so we only load Firebase when needed

let loaded = null;
function load() {
  if (!loaded) {
    loaded = Promise.all([firebaseApp(), import('firebase/auth'), import('firebase/firestore')]).then(([{ app: instance }, auth, fs]) => {
      const a = auth.getAuth(instance);
      a.useDeviceLanguage();
      return { auth, fs, a, db: fs.getFirestore(instance) };
    });
  }
  return loaded;
}

export const hasGoogleSession = () => firebaseEnabled && localStorage.getItem(SIGNED_IN_HINT) === '1';

/** Calls back with the Google user (or null) whenever the session changes. */
export async function watchAuth(cb) {
  if (!firebaseEnabled) { cb(null); return () => {}; }
  const { auth, a } = await load();
  return auth.onAuthStateChanged(a, async (u) => {
    if (u && await wasRevoked(u)) {
      // Signed out remotely: this device forgets the account's progress and goes back to a guest.
      ['marap_player', 'marap_history', 'marap_session', 'marap_last_sync'].forEach((k) => localStorage.removeItem(k));
      sessionStorage.setItem('marap_revoked', '1');
      await auth.signOut(a);
      return;
    }
    if (u) recordSession(u).catch(() => {});
    const info = u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', provider: u.providerData?.[0]?.providerId || 'password' } : null;
    if (info) { localStorage.setItem(SIGNED_IN_HINT, '1'); upsertAccount(activeSlot(), info); } else { localStorage.removeItem(SIGNED_IN_HINT); removeAccount(activeSlot()); }
    cb(info);
  });
}

/** Social providers Bladi Bars can sign in with (each must also be switched on in the Firebase console). */
export const SOCIAL = { google: 'google.com', apple: 'apple.com', facebook: 'facebook.com' };

function socialProvider(auth, kind) {
  if (kind === 'apple') {
    const p = new auth.OAuthProvider('apple.com');
    p.addScope('email'); p.addScope('name');
    return p;
  }
  if (kind === 'facebook') {
    const p = new auth.FacebookAuthProvider();
    p.addScope('email');
    return p;
  }
  const p = new auth.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
}

/** Opens the provider's sign-in popup; falls back to a full-page redirect when popups are blocked. */
export async function signInWithSocial(kind = 'google') {
  const { auth, a } = await load();
  await auth.setPersistence(a, auth.browserLocalPersistence);
  const provider = socialProvider(auth, kind);
  try {
    await auth.signInWithPopup(a, provider);
  } catch (e) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
      await auth.signInWithRedirect(a, provider);
      return;
    }
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
    throw e;
  }
}
export const signInWithGoogle = () => signInWithSocial('google');

/** Is this provider switched on in Firebase right now? Asked with the same call the sign-in popup makes first. */
const enabledCache = {};
export async function socialEnabled(kind) {
  if (!firebaseEnabled) return false;
  if (kind === 'google') return true;
  if (kind in enabledCache) return enabledCache[kind];
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${config.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: SOCIAL[kind], continueUri: `${location.origin}${import.meta.env.BASE_URL}login` }),
    });
    const msg = (await res.json()).error?.message || '';
    return (enabledCache[kind] = !/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(msg));
  } catch { return false; }
}

/** Username + password sign-in (Firebase Email/Password under the hood, see accounts.js). */
export async function signInWithUsername(username, password) {
  const { auth, a } = await load();
  await auth.setPersistence(a, auth.browserLocalPersistence);
  await auth.signInWithEmailAndPassword(a, usernameToEmail(username), password);
}

/** Creates a username + password account and signs it in. Firebase rejects a username already taken. */
export async function signUpWithUsername(username, password) {
  const { auth, a } = await load();
  await auth.setPersistence(a, auth.browserLocalPersistence);
  const cred = await auth.createUserWithEmailAndPassword(a, usernameToEmail(username), password);
  await auth.updateProfile(cred.user, { displayName: normalizeUsername(username) });
}

export async function signOutGoogle() {
  const { auth, a } = await load();
  await auth.signOut(a);
  localStorage.removeItem(SIGNED_IN_HINT);
  removeAccount(activeSlot());
}

/** The player's saved progress, or null. Rules only allow reading your own document. */
export async function loadCloud(uid) {
  const { fs, db } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'players', uid));
  return snap.exists() ? snap.data() : null;
}

/** Saves progress (whitelisted fields only; Firestore rules check them again). */
export async function saveCloud(uid, { player, history }) {
  const { fs, db } = await load();
  const p = player;
  await fs.setDoc(fs.doc(db, 'players', uid), {
    username: String(p.username).slice(0, 24),
    city: String(p.city || '').slice(0, 40),
    bio: String(p.bio || '').slice(0, 160),
    avatarHue: Number(p.avatarHue) || 0,
    favoriteArtist: p.favoriteArtist || null,
    photo: isSafePhoto(p.photo) ? p.photo : '',
    xp: Math.max(0, Math.round(p.xp) || 0),
    stats: p.stats,
    dailyStreak: p.dailyStreak,
    achievements: (p.achievements || []).slice(0, 50),
    dailyResults: Object.fromEntries(Object.entries(p.dailyResults || {}).slice(-60)),
    history: (history || []).slice(0, 30),
    createdAt: p.createdAt || new Date().toISOString(),
    updatedAt: fs.serverTimestamp(),
  });
  // Public leaderboard card (the rules check it matches the save just written). A banned player
  // is refused here, which must not break their own save, hence the separate write.
  if (!/^demo[_.-]/.test(String(p.username))) try { await fs.setDoc(fs.doc(db, 'leaderboard', uid), { ...toEntry(p, history), updatedAt: fs.serverTimestamp() }); }
  catch (e) { if (e?.code !== 'permission-denied') console.warn('leaderboard', e?.code || e); }
  // Lets the account panel show when the last cloud save happened.
  const at = new Date().toISOString();
  localStorage.setItem('marap_last_sync', at);
  window.dispatchEvent(new CustomEvent('marap:synced', { detail: at }));
}

/** Admin dashboard: every player document (Firestore rules allow this for admins only). */
export async function adminListPlayers() {
  const { fs, db } = await load();
  const snap = await fs.getDocs(fs.collection(db, 'players'));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data(), updatedAt: d.data().updatedAt?.toDate?.().toISOString() ?? null }));
}

/** Which sign-in methods Firebase accepts right now (asked with a throwaway, non-existent account). */
export async function passwordLoginEnabled() {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${config.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'probe@players.marap.app', password: 'probe-only-0', returnSecureToken: false }),
  });
  const msg = (await res.json()).error?.message || '';
  return !/PASSWORD_LOGIN_DISABLED|OPERATION_NOT_ALLOWED/.test(msg);
}

/** Admin: uids banned from the leaderboard. */
export async function adminListBanned() {
  const { fs, db } = await load();
  return new Set((await fs.getDocs(fs.collection(db, 'banned'))).docs.map((d) => d.id));
}

/** Admin: removes a player's card from the leaderboard and stops them publishing a new one. */
export async function adminBan(uid) {
  const { fs, db } = await load();
  await fs.setDoc(fs.doc(db, 'banned', uid), { at: fs.serverTimestamp() });
  await fs.deleteDoc(fs.doc(db, 'leaderboard', uid));
}

/** Admin: lets a player appear again (their card comes back at their next save). */
export async function adminUnban(uid) {
  const { fs, db } = await load();
  await fs.deleteDoc(fs.doc(db, 'banned', uid));
}

/* ---------- account security ---------- */

const secondsOf = (iso) => Math.floor(new Date(iso).getTime() / 1000);

/** True when "sign out everywhere" happened after this session signed in. */
async function wasRevoked(u) {
  const { fs, db } = await load();
  try {
    const sec = await fs.getDoc(fs.doc(db, 'security', u.uid));
    if (!sec.exists()) return false;
    const { authTime } = await u.getIdTokenResult();
    return secondsOf(authTime) <= sec.data().revokedAt;
  } catch { return false; }
}

/** Adds this sign-in to the account's history, once per sign-in (not on every page load). */
async function recordSession(u) {
  const { fs, db } = await load();
  const { authTime } = await u.getIdTokenResult();
  const mark = `${u.uid}:${secondsOf(authTime)}`;
  if (localStorage.getItem('marap_session') === mark) return;
  await fs.addDoc(fs.collection(db, 'players', u.uid, 'sessions'), {
    device: describeDevice(), provider: u.providerData?.[0]?.providerId || 'password', at: fs.serverTimestamp(),
  });
  localStorage.setItem('marap_session', mark);
}

/** The 10 most recent sign-ins, newest first, with a flag on this device's one. */
export async function listSessions(uid) {
  const { fs, db, a } = await load();
  const q = fs.query(fs.collection(db, 'players', uid, 'sessions'), fs.orderBy('at', 'desc'), fs.limit(10));
  const { authTime } = await a.currentUser.getIdTokenResult();
  const mine = secondsOf(authTime);
  return (await fs.getDocs(q)).docs.map((d) => {
    const at = d.data().at?.toDate?.() ?? null;
    return { id: d.id, ...d.data(), at: at?.toISOString() ?? null, current: Boolean(at) && Math.abs(at.getTime() / 1000 - mine) < 120 };
  });
}

/** Signs out every device, this one included: Firestore rules reject sessions older than now. */
export async function revokeEverywhere(uid) {
  const { fs, db, auth, a } = await load();
  await fs.setDoc(fs.doc(db, 'security', uid), { revokedAt: Math.floor(Date.now() / 1000) });
  await auth.signOut(a);
  localStorage.removeItem(SIGNED_IN_HINT);
  localStorage.removeItem('marap_session');
}

/**
 * Deletes the account and everything stored for it. Asks the player to confirm who they are first
 * (Google popup, or their password), as Firebase requires a fresh sign-in for this.
 */
export async function deleteAccount({ password } = {}) {
  const { fs, db, auth, a } = await load();
  const u = a.currentUser;
  if (!u) throw Object.assign(new Error('signed-out'), { code: 'auth/no-current-user' });
  const pid = u.providerData?.[0]?.providerId;
  const kind = Object.keys(SOCIAL).find((k) => SOCIAL[k] === pid);
  if (kind) await auth.reauthenticateWithPopup(u, socialProvider(auth, kind));
  else await auth.reauthenticateWithCredential(u, auth.EmailAuthProvider.credential(u.email, password || ''));
  const sessions = await fs.getDocs(fs.collection(db, 'players', u.uid, 'sessions'));
  await Promise.all(sessions.docs.map((d) => fs.deleteDoc(d.ref)));
  await fs.deleteDoc(fs.doc(db, 'leaderboard', u.uid)).catch(() => {});
  await fs.deleteDoc(fs.doc(db, 'players', u.uid));
  await fs.deleteDoc(fs.doc(db, 'security', u.uid)).catch(() => {});
  await auth.deleteUser(u);
  removeAccount(activeSlot());
  localStorage.removeItem(SIGNED_IN_HINT);
  localStorage.removeItem('marap_session');
  localStorage.removeItem('marap_last_sync');
}
