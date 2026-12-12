// Keeps the device's progress (localStorage, written by localApi.js) and the Google account's cloud save in sync.
import { loadCloud, saveCloud } from './firebase.js';
import { usernameFromEmail } from './accounts.js';

const PLAYER_KEY = 'marap_player';
const HISTORY_KEY = 'marap_history';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

const STAT_KEYS = ['gamesPlayed', 'answered', 'correct', 'perfectRounds', 'fastAnswers', 'dailiesPlayed', 'challengesPlayed'];

/** A Google display name turned into a valid Bladi Bars username (letters, digits, _ . -). */
export function usernameFrom(name, email) {
  const base = (name || email?.split('@')[0] || 'Joueur')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_').replace(/[^A-Za-z0-9_.-]/g, '');
  return (base || 'Joueur').slice(0, 24).padEnd(3, '_');
}

/**
 * Pure merge used on sign-in. If this device's progress was never attached to an account
 * (a guest), it is added to the account once; otherwise the account is the source of truth.
 */
export function mergeProgress({ local: deviceLocal, localHistory: deviceHistory, cloud, uid, google }) {
  // Progress that belongs to another account (switching accounts on one device) is never merged into this one.
  const foreign = Boolean(deviceLocal?.linkedUid && deviceLocal.linkedUid !== uid);
  const local = foreign ? null : deviceLocal;
  const localHistory = foreign ? [] : deviceHistory;
  // Guest progress is added to the player's own account once, but never to a shared demo account.
  const demo = /^demo[_.-]/.test(usernameFromEmail(google?.email) || '');
  const guest = !demo && local && local.linkedUid !== uid && local.xp > 0;
  if (!cloud) {
    const p = local ?? {};
    return {
      player: { ...p, linkedUid: uid, username: !p.username || p.username === 'Joueur' ? usernameFrom(google.name, google.email) : p.username },
      history: localHistory ?? [],
    };
  }
  const { history: cloudHistory = [], updatedAt, ...cp } = cloud;
  if (!guest) return { player: { ...local, ...cp, linkedUid: uid, _id: 'me', role: 'user' }, history: cloudHistory };
  const stats = { ...cp.stats };
  for (const k of STAT_KEYS) stats[k] = (cp.stats?.[k] || 0) + (local.stats?.[k] || 0);
  stats.bestAnswerStreak = Math.max(cp.stats?.bestAnswerStreak || 0, local.stats?.bestAnswerStreak || 0);
  const owned = new Map([...(cp.achievements || []), ...(local.achievements || [])].map((a) => [a.key, a]));
  const history = [...cloudHistory, ...(localHistory || [])].sort((a, b) => String(b.finishedAt).localeCompare(String(a.finishedAt))).slice(0, 30);
  return {
    player: {
      ...local, ...cp, _id: 'me', role: 'user', linkedUid: uid,
      xp: (cp.xp || 0) + (local.xp || 0),
      stats,
      achievements: [...owned.values()],
      dailyResults: { ...(cp.dailyResults || {}), ...(local.dailyResults || {}) },
      dailyStreak: (local.dailyStreak?.count || 0) > (cp.dailyStreak?.count || 0) ? local.dailyStreak : cp.dailyStreak,
    },
    history,
  };
}

/** On sign-in: merge, store on the device, upload. Returns the merged player. */
export async function linkAccount(google) {
  const cloud = await loadCloud(google.uid);
  const merged = mergeProgress({ local: read(PLAYER_KEY, null), localHistory: read(HISTORY_KEY, []), cloud, uid: google.uid, google });
  localStorage.setItem(PLAYER_KEY, JSON.stringify(merged.player));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(merged.history));
  await saveCloud(google.uid, merged);
  return merged.player;
}

/** Uploads progress a moment after each saved game (debounced). Returns a stop function. */
let flushNow = null;
/** Saves right now whatever is waiting in the debounce (used before switching accounts). */
export async function flushSave() { await flushNow?.(); }

export function startAutoSave(uid, onError) {
  let timer = null;
  const send = () => saveCloud(uid, { player: read(PLAYER_KEY, null), history: read(HISTORY_KEY, []) });
  const push = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; send().catch(onError); }, 1200);
  };
  flushNow = async () => { if (timer === null) return; clearTimeout(timer); timer = null; await send().catch(onError); };
  window.addEventListener('marap:progress', push);
  return () => { clearTimeout(timer); window.removeEventListener('marap:progress', push); if (flushNow) flushNow = null; };
}

/** On sign-out the device goes back to a fresh guest (the account keeps everything). */
export function resetDevice() {
  localStorage.removeItem(PLAYER_KEY);
  localStorage.removeItem(HISTORY_KEY);
}
