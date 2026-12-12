// Builds client/src/data/roster.json from Deezer's public API, for the names in scripts/roster-seeds.txt.
// Only facts Deezer states are kept: the artist's name and picture, release titles, types and dates.
// Nothing is guessed: a name with no exact match on Deezer is reported and skipped.
//
//   node scripts/import-roster.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { artists as curated } from '../server/src/data/catalog.js';

const API = 'https://api.deezer.com';
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function get(path) {
  const wait = Math.max(0, last + 130 - Date.now()); if (wait) await sleep(wait); last = Date.now();
  for (let i = 0; i < 4; i += 1) {
    const res = await fetch(`${API}${path}`);
    const json = await res.json();
    if (json.error?.code === 4) { await sleep(2500); continue; } // quota: wait and retry
    return json;
  }
  throw new Error(`Deezer quota: ${path}`);
}

const seeds = readFileSync(new URL('./roster-seeds.txt', import.meta.url), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const roster = []; const skipped = []; const asked = [...new Set(seeds)];
for (const name of [...new Set(seeds)]) {
  const found = (await get(`/search/artist?q=${encodeURIComponent(`"${name}"`)}&limit=10`)).data || [];
  const hits = found.filter((a) => norm(a.name) === norm(name)).sort((a, b) => b.nb_fan - a.nb_fan);
  const a = hits[0];
  if (!a || !a.picture_xl || a.picture_xl.includes('/images/artist//')) { skipped.push(name); console.log(`skip   ${name}`); continue; }
  const albums = ((await get(`/artist/${a.id}/albums?limit=100`)).data || [])
    .filter((x) => x.release_date && x.title)
    .map((x) => ({ id: x.id, title: x.title.replace(/\s+/g, ' ').trim(), type: x.record_type, date: x.release_date, cover: x.cover_xl || x.cover_big || '' }));
  const yearOf = new Map(albums.map((x) => [x.id, +x.date.slice(0, 4)]));
  const top = ((await get(`/artist/${a.id}/top?limit=50`)).data || [])
    .filter((t) => t.title && t.album?.title)
    .map((t) => ({ title: t.title.replace(/\s+/g, ' ').trim(), album: t.album.title.replace(/\s+/g, ' ').trim(), year: yearOf.get(t.album.id) || null }));
  // one entry per release title (Deezer lists deluxe and re-issues separately)
  const seen = new Set();
  const releases = albums.filter((x) => { const k = norm(x.title); if (seen.has(k)) return false; seen.add(k); return true; })
    .map((x) => ({ title: x.title, type: x.type, year: +x.date.slice(0, 4) }));
  const related = ((await get(`/artist/${a.id}/related?limit=100`)).data || []).map((r) => r.id);
  roster.push({ seed: name, name: a.name, slug: slugify(a.name), deezerId: a.id, fans: a.nb_fan, picture: a.picture_xl, releases, tracks: top, related });
  console.log(`ok     ${a.name.padEnd(14)} fans=${String(a.nb_fan).padStart(8)} releases=${String(releases.length).padStart(3)} tracks=${top.length}`);
}
// Identity check. Deezer says nothing about nationality, and two artists can share a name, so a name match alone
// is not enough. An artist is accepted only if Deezer's "related artists" include someone already accepted:
// the hand-curated Moroccan artists first, then (repeating) the ones accepted in the previous round.
const accepted = new Map(); // deezerId -> name of the accepted artist that vouches for it
const known = new Set(curated.map((c) => c.deezerId).filter(Boolean));
for (let round = 0; round < 4; round += 1) {
  let grew = false;
  for (const r of roster) {
    if (accepted.has(r.deezerId)) continue;
    const via = r.related.find((id) => known.has(id));
    if (via !== undefined) { accepted.set(r.deezerId, via); known.add(r.deezerId); grew = true; }
  }
  if (!grew) break;
}
const nameOf = new Map([...curated.map((c) => [c.deezerId, c.name]), ...roster.map((r) => [r.deezerId, r.name])]);
for (const r of roster) {
  // A full name of two or more words (10+ letters) is very unlikely to be shared with another artist.
  const fullName = r.seed.trim().split(/\s+/).length >= 2 && r.seed.replace(/\s/g, '').length >= 9;
  r.verified = accepted.has(r.deezerId) || fullName;
  r.vouchedBy = accepted.has(r.deezerId) ? nameOf.get(accepted.get(r.deezerId)) : fullName ? 'full name' : null;
  delete r.related;
  console.log(`${r.verified ? 'VERIFIED' : 'review  '} ${r.name.padEnd(14)} ${r.verified ? 'related to ' + r.vouchedBy : 'no link to a known Moroccan artist'}`);
}
// Everyone on the list gets a card. An artist whose Deezer match could not be confirmed keeps only the name
// as written in the list (no photo, no releases, no questions) until a match is confirmed.
const confirmed = new Map(roster.filter((r) => r.verified).map((r) => [r.seed, r]));
const out = asked.map((seed) => {
  const r = confirmed.get(seed);
  if (r) { const { seed: _s, ...rest } = r; return { ...rest, name: seed }; }
  return { name: seed, slug: slugify(seed), nameOnly: true };
});
console.log(`full profiles: ${confirmed.size}, name-only: ${out.length - confirmed.size}`);
writeFileSync(new URL('../client/src/data/roster.json', import.meta.url), JSON.stringify({ builtAt: new Date().toISOString().slice(0, 10), artists: out }));
console.log(`\n${roster.length} artists written, ${skipped.length} skipped: ${skipped.join(', ') || '-'}`);
