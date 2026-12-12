// Image Reveal: a rapper's portrait opens tile by tile. Type the name before it is fully visible.
// Five rounds; every tile that opens and every wrong guess costs points.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Target } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games, shuffle } from '../../lib/content.js';
import { ArtistArt } from '../../components/ui.jsx';
import { GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';

const ROUNDS = 5;
const GRID = 4; // 4 x 4 tiles
const START_OPEN = 3;
const TILE_MS = 2200;
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const TEXT = {
  fr: { round: 'Manche', type: 'Tape le nom du rappeur…', guess: 'Valider', skip: 'Je passe', wrong: 'Mauvais nom (−10)', right: 'Bien joué', answer: 'C’était', next: 'Manche suivante', finish: 'Voir le score', tiles: 'cases', pts: 'pts', best: 'Cases ouvertes', found: 'Trouvés', great: 'Œil de lynx', ok: 'Pas mal', share: 'Image Reveal : {n}/5 trouvés · {s} pts' },
  en: { round: 'Round', type: 'Type the rapper’s name…', guess: 'Guess', skip: 'Skip', wrong: 'Wrong name (−10)', right: 'Nice', answer: 'It was', next: 'Next round', finish: 'See score', tiles: 'tiles', pts: 'pts', best: 'Tiles opened', found: 'Found', great: 'Eagle eye', ok: 'Not bad', share: 'Image Reveal: {n}/5 found · {s} pts' },
  dr: { round: 'الجولة', type: 'كتب سمية الرابور…', guess: 'تحقق', skip: 'نعدي', wrong: 'سمية غالطة (−10)', right: 'مزيان', answer: 'كان', next: 'الجولة الجاية', finish: 'شوف النتيجة', tiles: 'مربعات', pts: 'نقط', best: 'مربعات مفتوحة', found: 'لقيتي', great: 'عين الصقر', ok: 'ماشي ناقص', share: 'كشف الصورة: {n}/5 · {s} نقطة' },
};

export default function ImageReveal() {
  const { tx, lang, t } = useI18n();
  const L = TEXT[lang] || TEXT.fr;
  const game = games.find((g) => g.slug === 'image-reveal');
  useDocumentMeta(tx(game.title), tx(game.description));
  const { record, reset } = useRecordResult();
  const pool = useMemo(() => artists.filter((a) => a.imageUrl), []);
  const [deck, setDeck] = useState(() => shuffle(pool).slice(0, ROUNDS));
  const [round, setRound] = useState(0);
  const [order, setOrder] = useState(() => shuffle([...Array(GRID * GRID).keys()]));
  const [open, setOpen] = useState(START_OPEN);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(0);
  const [state, setState] = useState('play'); // play | found | missed
  const [results, setResults] = useState([]); // { ok, points, tiles }
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(null);
  const inputRef = useRef(null);
  const target = deck[round];

  // one more tile every few seconds; when every tile is open the round is lost
  useEffect(() => {
    if (state !== 'play') return undefined;
    if (open >= GRID * GRID) { endRound(false); return undefined; }
    const id = setTimeout(() => setOpen((o) => o + 1), TILE_MS);
    return () => clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state, round]);
  useEffect(() => { inputRef.current?.focus(); }, [round, state]);

  const points = Math.max(10, 100 - (open - START_OPEN) * 7 - wrong * 10);
  const endRound = useCallback((ok) => {
    setState(ok ? 'found' : 'missed');
    setResults((r) => [...r, { ok, points: ok ? points : 0, tiles: open }]);
  }, [points, open]);

  const suggestions = useMemo(() => {
    const q = norm(value); if (q.length < 2) return [];
    return pool.filter((a) => norm(a.name).includes(q)).slice(0, 5);
  }, [value, pool]);

  const submit = (name) => {
    const guess = name ?? value; if (!guess.trim() || state !== 'play') return;
    if (norm(guess) === norm(target.name)) { endRound(true); return; }
    setWrong((w) => w + 1); setValue('');
  };
  const next = async () => {
    if (round + 1 < ROUNDS) {
      setRound(round + 1); setOrder(shuffle([...Array(GRID * GRID).keys()])); setOpen(START_OPEN); setValue(''); setWrong(0); setState('play');
      return;
    }
    setFinished(true);
    const score = results.reduce((s, r) => s + r.points, 0), found = results.filter((r) => r.ok).length;
    setSaved(await record({ gameSlug: 'image-reveal', score, correct: found, total: ROUNDS, xp: Math.round(score / 12), detail: t('history.memory', { moves: found, secs: ROUNDS }) }));
  };
  const again = () => { reset(); setSaved(null); setFinished(false); setResults([]); setDeck(shuffle(pool).slice(0, ROUNDS)); setRound(0); setOrder(shuffle([...Array(GRID * GRID).keys()])); setOpen(START_OPEN); setValue(''); setWrong(0); setState('play'); };

  const score = results.reduce((s, r) => s + r.points, 0), found = results.filter((r) => r.ok).length;
  const revealed = new Set(state === 'play' ? order.slice(0, open) : order);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent} />
      {!finished && target && (
        <div className="card overflow-hidden p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between text-sm font-bold text-mute">
            <span>{L.round} {round + 1}/{ROUNDS}</span>
            <span className="inline-flex items-center gap-1.5"><Eye size={14} />{Math.min(open, GRID * GRID)}/{GRID * GRID} {L.tiles}</span>
            <span className="inline-flex items-center gap-1.5 text-gold"><Target size={14} />{state === 'play' ? points : score} {L.pts}</span>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-2xl bg-coal">
            <div className="absolute inset-0"><ArtistArt artist={target} big color /></div>
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }} aria-hidden="true">
              {Array.from({ length: GRID * GRID }, (_, i) => (
                <div key={i} className={`border border-black/40 bg-[#120d10] transition-opacity duration-500 ${revealed.has(i) ? 'opacity-0' : 'opacity-100'}`} />
              ))}
            </div>
          </div>
          {state === 'play' ? (
            <form className="mx-auto mt-5 max-w-md" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <input ref={inputRef} value={value} onChange={(e) => setValue(e.target.value)} placeholder={L.type} className="input w-full" autoComplete="off" aria-label={L.type} />
              {suggestions.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {suggestions.map((a) => <li key={a.slug}><button type="button" onClick={() => submit(a.name)} className="rounded-full bg-white/[.07] px-3 py-1.5 text-sm font-bold hover:bg-blood hover:text-ink">{a.name}</button></li>)}
                </ul>
              )}
              {wrong > 0 && <p className="mt-2 text-sm font-bold text-neon" role="status">{L.wrong}</p>}
              <div className="mt-4 flex gap-3">
                <button className="btn btn-primary flex-1 justify-center">{L.guess}</button>
                <button type="button" className="btn btn-ghost" onClick={() => endRound(false)}>{L.skip}</button>
              </div>
            </form>
          ) : (
            <div className="mt-5 text-center">
              <p className="display text-3xl">{state === 'found' ? L.right : L.answer}{state === 'missed' ? `: ${target.name}` : ` · ${target.name}`}</p>
              <button className="btn btn-primary mt-4" onClick={next}>{round + 1 < ROUNDS ? L.next : L.finish}</button>
            </div>
          )}
        </div>
      )}
      {finished && (
        <ResultCard kicker={tx(game.title)} headline={found >= 4 ? L.great : L.ok} value={score} unit={L.pts} celebrate={found >= 3} result={saved} onAgain={again}
          stats={[[L.found, `${found}/${ROUNDS}`, Target], [L.best, results.reduce((s, r) => s + r.tiles, 0), Eye]]}
          shareText={L.share.replace('{n}', found).replace('{s}', score)} />
      )}
    </div>
  );
}
