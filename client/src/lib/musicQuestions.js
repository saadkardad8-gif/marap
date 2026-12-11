// Pure question builders for the music games (no React, no network): easy to test.
import { shuffle } from './content.js';

const pickN = (arr, n, exclude = []) => shuffle(arr.filter((x) => !exclude.includes(x))).slice(0, n);

/** Builds the round's questions from the library. Options are shuffled; `answer` is the right option's index. */
export function buildQuestions(mode, lib, rounds) {
  const artistNames = lib.map((l) => l.artist.name);
  const all = lib.flatMap((l) => l.items.map((item) => ({ item, artist: l.artist })));
  const used = new Set();
  const out = [];
  if (mode === 'first') {
    // Two dated releases from different years; the answer is the older one.
    const dated = all.filter((x) => x.item.year);
    for (let tries = 0; tries < 300 && out.length < rounds; tries++) {
      const [p, q] = pickN(dated, 2);
      if (!p || !q || p.item.year === q.item.year) continue;
      const key = [p.item.id, q.item.id].sort().join('-');
      if (used.has(key) || out.some((o) => o.pair.some((x) => x.item.id === p.item.id || x.item.id === q.item.id))) continue;
      used.add(key);
      const older = p.item.year < q.item.year ? 0 : 1;
      const pair = [p, q];
      out.push({ kind: 'pair', pair, item: pair[older].item, artist: pair[older].artist, options: pair.map((x) => `${x.item.title} · ${x.artist.name}`), answer: older });
    }
    return out;
  }
  for (const { item, artist } of shuffle(all)) {
    if (out.length >= rounds) break;
    const key = `${artist.slug}-${item.title.toLowerCase()}`;
    if (used.has(key)) continue;
    used.add(key);
    // Spread rounds across artists: no more than two from the same one.
    if (out.filter((q) => q.artist.slug === artist.slug).length >= 2) continue;
    let kind = 'artist';
    let options;
    if (mode === 'blind' && out.length % 2 === 1) {
      // Every other blind-test round asks for the title, using the same artist's other tracks when possible.
      const own = lib.find((l) => l.artist.slug === artist.slug).items.map((x) => x.title).filter((x) => x !== item.title);
      const others = all.filter((x) => x.artist.slug !== artist.slug).map((x) => x.item.title);
      const distractors = [...pickN(own, 3), ...pickN(others, 3)].filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 3);
      if (distractors.length === 3) { kind = 'title'; options = shuffle([item.title, ...distractors]); }
    }
    if (mode === 'zoom') {
      const others = all.filter((x) => x.item.title !== item.title).map((x) => `${x.item.title} · ${x.artist.name}`);
      const right = `${item.title} · ${artist.name}`;
      options = shuffle([right, ...pickN([...new Set(others)], 3)]);
      out.push({ kind: 'album', item, artist, options, answer: options.indexOf(right) });
      continue;
    }
    if (!options) {
      options = shuffle([artist.name, ...pickN(artistNames, 3, [artist.name])]);
    }
    const right = kind === 'title' ? item.title : artist.name;
    out.push({ kind, item, artist, options, answer: options.indexOf(right) });
  }
  return out;
}
