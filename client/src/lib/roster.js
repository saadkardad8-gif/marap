// Rappers imported from Deezer (data/roster.json). Only artists the import script could tie to the Moroccan scene
// (Deezer lists them as related to an already accepted artist) are used: a bare name match may be someone else.
import data from '../data/roster.json';

const t3 = (en, fr, dr) => ({ en, fr: fr ?? en, dr: dr ?? en });
const PALETTES = [['#38bdf8', '#0b1220'], ['#f97316', '#1a0b04'], ['#a78bfa', '#120b22'], ['#34d399', '#06150f'], ['#f43f5e', '#1c070c'], ['#facc15', '#171204']];
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

function toArtist(a) {
  if (a.nameOnly) { // on the list, but no Deezer match could be confirmed yet: just the name, with generated poster art
    return {
      name: a.name, slug: a.slug, city: '', generation: '', featured: false, styles: [], clues: [], palette: PALETTES[Math.abs(hash(a.slug)) % PALETTES.length],
      bio: t3('Profile being verified.', 'Profil en cours de vérification.', 'البروفايل قيد التحقق.'),
      tracks: [], releases: [], topTracks: [], imageUrl: '', fans: 0, roster: true, nameOnly: true,
    };
  }
  const years = a.releases.map((r) => r.year).sort((x, y) => x - y);
  const [first, last, n] = [years[0], years[years.length - 1], a.releases.length];
  return {
    name: a.name, slug: a.slug, deezerRef: a.deezerId, city: '', generation: '', featured: false, styles: [], clues: [],
    palette: PALETTES[Math.abs(hash(a.slug)) % PALETTES.length],
    bio: t3(
      `${a.name} has ${n} releases listed on Deezer, from ${first} to ${last}.`,
      `${a.name} compte ${n} sorties sur Deezer, de ${first} à ${last}.`,
      `${a.name} عندو ${n} إصدار فـ Deezer، من ${first} حتى ${last}.`,
    ),
    tracks: [], releases: a.releases, topTracks: a.tracks, imageUrl: a.picture, fans: a.fans, roster: true,
  };
}

export const rosterArtists = data.artists.filter((a) => a.nameOnly || (a.verified && a.releases.length >= 3)).map(toArtist);
