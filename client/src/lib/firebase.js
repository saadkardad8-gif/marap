import { isSafePhoto } from './photo.js';
import { usernameToEmail } from './accounts.js';
import { toEntry } from './leaderboard.js';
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
    loaded = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]).then(([app, auth, fs]) => {
      const instance = app.initializeApp(config);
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
  return auth.onAuthStateChanged(a, (u) => {
    if (u) localStorage.setItem(SIGNED_IN_HINT, '1'); else localStorage.removeItem(SIGNED_IN_HINT);
    cb(u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', provider: u.providerData?.[0]?.providerId || 'password' } : null);
  });
}

/** Opens Google's sign-in popup; falls back to a full-page redirect when popups are blocked. */
export async function signInWithGoogle() {
  const { auth, a } = await load();
  await auth.setPersistence(a, auth.browserLocalPersistence);
  const provider = new auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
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
  await auth.updateProfile(cred.user, { displayName: username });
}

export async function signOutGoogle() {
  const { auth, a } = await load();
  await auth.signOut(a);
  localStorage.removeItem(SIGNED_IN_HINT);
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
