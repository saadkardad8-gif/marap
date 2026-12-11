// Rappers stored in the database (Firestore collection "artists").
// - Reading is public and uses Firestore's REST API: no Firebase SDK download for visitors.
// - Writing is admin-only (enforced by firestore.rules) and goes through the SDK, signed in.
// - If the database can't be reached, callers fall back to the bundled catalog.
import { artists as catalog } from './content.js';

const env = import.meta.env || {}; // undefined when imported from a Node script
const PROJECT = env.VITE_FIREBASE_PROJECT_ID;
const KEY = env.VITE_FIREBASE_API_KEY;
export const artistsDbEnabled = Boolean(PROJECT && KEY);
export const ADMIN_UIDS = (env.VITE_ADMIN_UIDS || '').split(',').map((s) => s.trim()).filter(Boolean);

const FIELDS = ['name', 'slug', 'city', 'generation', 'styles', 'bio', 'tracks', 'clues', 'deezerId', 'spotifyId', 'imageUrl', 'imagePosition', 'imageCredit', 'palette', 'featured'];
const CACHE_KEY = 'marap_db_artists_v1';
const CACHE_TTL = 30 * 60e3;

/** Firestore REST values ({ stringValue: 'x' } …) to plain JS. Exported for tests. */
export function fromFirestore(v) {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestore);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, fromFirestore(x)]));
  if ('timestampValue' in v) return v.timestampValue;
  return null;
}

/** All artists from the database, or null when it can't be reached. Cached for 30 min on the device. */
export async function fetchDbArtists({ fresh = false } = {}) {
  if (!artistsDbEnabled) return null;
  if (!fresh) {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY));
      if (c && Date.now() - c.at < CACHE_TTL) return c.artists;
    } catch { /* ignore a corrupted cache */ }
  }
  try {
    const out = [];
    let page = '';
    do {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artists?pageSize=100&key=${KEY}${page ? `&pageToken=${page}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const json = await res.json();
      for (const d of json.documents || []) out.push(fromFirestore({ mapValue: { fields: d.fields } }));
      page = json.nextPageToken || '';
    } while (page);
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), artists: out }));
    return out;
  } catch { return null; }
}

/**
 * Database artists merged over the bundled catalog by slug: the database wins for artists it has,
 * catalog-only artists stay, and artists added only in the database appear too.
 */
export function mergeArtists(db) {
  if (!db?.length) return catalog;
  const bySlug = new Map(catalog.map((a) => [a.slug, a]));
  for (const a of db) if (a?.slug && a?.name) bySlug.set(a.slug, { ...bySlug.get(a.slug), ...a, _id: a.slug });
  return [...bySlug.values()];
}

/** Admin: writes every catalog artist to the database (create or overwrite). Returns the count. */
export async function publishCatalogToDb() {
  const [{ initializeApp, getApps }, fs] = await Promise.all([import('firebase/app'), import('firebase/firestore')]);
  const app = getApps()[0] ?? initializeApp({ apiKey: KEY, projectId: PROJECT, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, appId: import.meta.env.VITE_FIREBASE_APP_ID });
  const db = fs.getFirestore(app);
  const batch = fs.writeBatch(db);
  for (const a of catalog) {
    const doc = Object.fromEntries(FIELDS.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]));
    batch.set(fs.doc(db, 'artists', a.slug), { ...doc, updatedAt: fs.serverTimestamp() });
  }
  await batch.commit();
  sessionStorage.removeItem(CACHE_KEY);
  return catalog.length;
}
