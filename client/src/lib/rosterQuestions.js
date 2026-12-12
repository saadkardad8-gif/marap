// Questions generated from the roster (see scripts/import-roster.mjs): every fact in a question is a release
// title, type or year that Deezer lists for that artist. Nothing is invented, so a wrong answer can only come from
// a wrong catalogue entry, which the import script reports.
const t3 = (en, fr, dr) => ({ en, fr: fr ?? en, dr: dr ?? en });
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const GENERIC = /^(intro|outro|untitled|single|ep|album|freestyle|remix|instrumental|interlude)$/i;
const NOW = new Date().getFullYear();

/** Releases worth asking about: clear title, plausible year, and a title that belongs to one artist only. */
export function usableReleases(artists) {
  const owners = new Map();
  for (const a of artists) for (const r of a.releases || []) {
    const k = norm(r.title); if (!k) continue;
    owners.set(k, new Set([...(owners.get(k) || []), a.slug]));
  }
  const out = new Map();
  for (const a of artists) {
    const seen = new Set();
    const list = (a.releases || []).filter((r) => {
      const k = norm(r.title);
      if (!k || seen.has(k) || r.title.length > 48 || GENERIC.test(r.title.trim())) return false;
      if (owners.get(k).size > 1) return false;
      if (!(r.year >= 1995 && r.year <= NOW)) return false;
      seen.add(k); return true;
    });
    if (list.length >= 3) out.set(a.slug, list);
  }
  return out;
}

export function buildRosterQuestions(artists, rand = Math.random) {
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const usable = usableReleases(artists);
  const people = artists.filter((a) => usable.has(a.slug));
  if (people.length < 4) return [];
  const allTitles = people.flatMap((a) => usable.get(a.slug).map((r) => r.title));
  const out = [];
  const add = (q) => out.push({ clues: [], explanation: null, ...q });

  for (const a of people) {
    const rel = usable.get(a.slug);
    const others = people.filter((p) => p.slug !== a.slug);
    const mine = new Set(rel.map((r) => r.title));
    const foreignTitles = allTitles.filter((x) => !mine.has(x));
    for (const r of rel) {
      const yr = `${r.year}`;
      const kind = r.type === 'ep' ? 'EP' : r.type === 'single' ? 'single' : 'album';
      const kindFr = r.type === 'ep' ? 'EP' : r.type === 'single' ? 'single' : 'album';
      // 1. who released it
      add({ type: 'guess-rapper', difficulty: 'medium', prompt: t3(`Who released the ${kind} "${r.title}" (${yr})?`, `Qui a sorti le ${kindFr} « ${r.title} » (${yr}) ?`, `شكون خرج ${kindFr} «${r.title}» (${yr})؟`),
        options: [a.name, ...shuffle(others).slice(0, 3).map((p) => p.name)], answerIndex: 0 });
      // 2. which of these is by the artist
      add({ type: 'guess-song', difficulty: 'hard', prompt: t3(`Which of these is a release by ${a.name}?`, `Lequel de ces titres est de ${a.name} ?`, `شمن وحدة فهادو ديال ${a.name}؟`),
        options: [r.title, ...shuffle(foreignTitles).slice(0, 3)], answerIndex: 0 });
      // 3. which year
      const years = shuffle([r.year - 2, r.year - 1, r.year + 1, r.year + 2].filter((y) => y >= 1995 && y <= NOW)).slice(0, 3);
      if (years.length === 3) add({ type: 'guess-song', difficulty: 'hard', prompt: t3(`In which year did ${a.name} release "${r.title}"?`, `En quelle année ${a.name} a-t-il sorti « ${r.title} » ?`, `فشمن عام خرج ${a.name} «${r.title}»؟`),
        options: [yr, ...years.map(String)], answerIndex: 0 });
    }
    // 4. which came first (pairs from the same artist, different years)
    const pairs = [];
    for (let i = 0; i < rel.length; i += 1) for (let j = i + 1; j < rel.length; j += 1) if (rel[i].year !== rel[j].year) pairs.push([rel[i], rel[j]]);
    for (const [x, y] of shuffle(pairs).slice(0, 6)) {
      const [first, second] = x.year < y.year ? [x, y] : [y, x];
      add({ type: 'guess-song', difficulty: 'medium', prompt: t3(`Which came first from ${a.name}: "${first.title}" or "${second.title}"?`, `Lequel est sorti en premier chez ${a.name} : « ${first.title} » ou « ${second.title} » ?`, `شمن وحدة خرجات الأولى عند ${a.name}: «${first.title}» ولا «${second.title}»؟`),
        options: [first.title, second.title], answerIndex: 0 });
    }
    // 5. earliest / latest release on Deezer
    const years = new Set(rel.map((r) => r.year));
    if (rel.length >= 4 && years.size >= 3) {
      const sorted = [...rel].sort((p, q) => p.year - q.year);
      const first = sorted[0]; const last = sorted[sorted.length - 1];
      if (sorted[1].year > first.year) add({ type: 'guess-song', difficulty: 'hard', prompt: t3(`Which is ${a.name}'s earliest release on Deezer?`, `Quelle est la plus ancienne sortie de ${a.name} sur Deezer ?`, `شمن أقدم إصدار ديال ${a.name} فـ Deezer؟`),
        options: [first.title, ...shuffle(rel.filter((r) => r.year > first.year)).slice(0, 3).map((r) => r.title)], answerIndex: 0 });
      if (sorted[sorted.length - 2].year < last.year) add({ type: 'guess-song', difficulty: 'hard', prompt: t3(`Which is ${a.name}'s most recent release on Deezer?`, `Quelle est la sortie la plus récente de ${a.name} sur Deezer ?`, `شمن آخر إصدار ديال ${a.name} فـ Deezer؟`),
        options: [last.title, ...shuffle(rel.filter((r) => r.year < last.year)).slice(0, 3).map((r) => r.title)], answerIndex: 0 });
    }
    // 6. which release a track is on
    const albumTitles = rel.map((r) => r.title);
    const byNorm = new Map(rel.map((r) => [norm(r.title), r.title]));
    for (const tr of (a.topTracks || a.tracks || []).slice(0, 12)) {
      const album = byNorm.get(norm(tr.album));
      if (!album || norm(tr.title) === norm(album) || tr.title.length > 48 || GENERIC.test(tr.title.trim())) continue;
      const wrong = shuffle(albumTitles.filter((x) => x !== album)).slice(0, 3);
      if (wrong.length === 3) add({ type: 'guess-song', difficulty: 'hard', prompt: t3(`On which release is ${a.name}'s "${tr.title}"?`, `Sur quelle sortie de ${a.name} se trouve « ${tr.title} » ?`, `فشمن إصدار ديال ${a.name} كاين «${tr.title}»؟`),
        options: [album, ...wrong], answerIndex: 0 });
    }
  }
  return out;
}
