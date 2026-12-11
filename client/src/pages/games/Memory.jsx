// Memory Flip: 12 face-down cards. Each pair is a rapper's photo and the cover of one of their albums (from Deezer).
// Fewer moves and less time mean more points.
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Footprints, RotateCcw, Target } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games, shuffle } from '../../lib/content.js';
import { artistAlbums } from '../../lib/preview.js';
import { ArtistArt, Spinner } from '../../components/ui.jsx';
import { GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';
import { MoroccoStar } from '../../components/Brand.jsx';

const PAIRS = 6;
const BEST_KEY = 'marap_memory_best';

/** Six artists that have both a photo and at least one album on Deezer; one random album each. */
async function dealCards() {
  const pool = shuffle(artists.filter((a) => a.imageUrl && a.deezerId));
  const picked = [];
  for (const artist of pool) {
    if (picked.length >= PAIRS) break;
    const albums = await artistAlbums(artist.deezerId);
    if (albums.length) picked.push({ artist, album: shuffle(albums)[0] });
  }
  if (picked.length < 4) return null;
  return shuffle(picked.flatMap(({ artist, album }) => [
    { id: `${artist.slug}-face`, pair: artist.slug, kind: 'face', artist },
    { id: `${artist.slug}-cover`, pair: artist.slug, kind: 'cover', artist, album },
  ]));
}

function Card({ card, open, matched, onClick }) {
  const { t } = useI18n();
  return (
    <button onClick={onClick} disabled={open || matched} aria-label={open || matched ? (card.kind === 'face' ? card.artist.name : `${card.album.title} · ${card.artist.name}`) : t('memory.hidden')}
      className="relative aspect-[3/4] w-full [perspective:900px]">
      <motion.div animate={{ rotateY: open || matched ? 180 : 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} className="relative size-full [transform-style:preserve-3d]">
        {/* back of the card */}
        <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border border-blood/40 bg-[radial-gradient(circle_at_50%_30%,#3a2c12,#16120d_70%)] [backface-visibility:hidden]">
          <div className="zellige absolute inset-0 opacity-70" />
          <MoroccoStar className="relative w-1/2 opacity-80" color="#ffcc00" width={3} />
          <span className="display absolute bottom-2 text-lg text-blood/80">MARAP</span>
        </div>
        {/* face of the card */}
        <div className={`absolute inset-0 overflow-hidden rounded-2xl border-2 bg-coal [backface-visibility:hidden] [transform:rotateY(180deg)] ${matched ? 'border-mint' : 'border-blood'}`}>
          {card.kind === 'face' ? <ArtistArt artist={card.artist} fade /> : <img src={card.album.coverBig || card.album.cover} alt="" className="size-full object-cover" />}
          <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-lg bg-black/70 px-2 py-1 text-start text-[11px] font-extrabold backdrop-blur">
            {card.kind === 'face' ? card.artist.name : card.album.title}
          </span>
        </div>
      </motion.div>
    </button>
  );
}

export default function Memory() {
  const { t, tx } = useI18n();
  const game = games.find((g) => g.slug === 'memory');
  useDocumentMeta(tx(game.title), tx(game.description));
  const { record, reset } = useRecordResult();
  const [cards, setCards] = useState(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState([]); // ids of face-up, unmatched cards (max 2)
  const [matched, setMatched] = useState([]); // pair keys found
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(null);
  const [saved, setSaved] = useState(null);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY)) || null);
  const lock = useRef(false);

  const deal = useCallback(async () => {
    reset(); setSaved(null); setDone(null); setError(false); setCards(null); setOpen([]); setMatched([]); setMoves(0); setStartedAt(null);
    const c = await dealCards();
    if (!c) { setError(true); return; }
    setCards(c);
  }, [reset]);
  useEffect(() => { deal(); }, [deal]);

  // Clock ticks while playing.
  useEffect(() => {
    if (!startedAt || done) return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [startedAt, done]);

  const pairs = cards ? cards.length / 2 : PAIRS;
  const flip = (card) => {
    if (lock.current || open.includes(card.id) || matched.includes(card.pair)) return;
    if (!startedAt) setStartedAt(Date.now());
    const next = [...open, card.id];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next.map((id) => cards.find((c) => c.id === id));
    if (a.pair === b.pair) {
      const found = [...matched, a.pair];
      setMatched(found); setOpen([]);
      if (found.length === pairs) finish(moves + 1);
    } else {
      lock.current = true;
      setTimeout(() => { setOpen([]); lock.current = false; }, 900);
    }
  };

  const finish = async (totalMoves) => {
    const secs = Math.round((Date.now() - (startedAt || Date.now())) / 1000);
    // Perfect play is `pairs` moves; every extra move and second costs points.
    const score = Math.max(100, 2000 - (totalMoves - pairs) * 120 - secs * 10);
    setDone({ moves: totalMoves, secs, score });
    if (!best || score > best) { localStorage.setItem(BEST_KEY, String(score)); setBest(score); }
    // correct/total = pairs found / moves made, so a flawless game (one move per pair) counts as a perfect round
    setSaved(await record({ gameSlug: 'memory', score, correct: pairs, total: totalMoves, xp: Math.round(score / 20), detail: t('history.memory', { moves: totalMoves, secs }) }));
  };

  const elapsed = startedAt ? Math.round(((done ? startedAt + done.secs * 1000 : now) - startedAt) / 1000) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent}
        right={cards && !done && (
          <div className="flex items-center gap-2">
            <span className="pill-count"><Footprints size={14} className="text-blood" />{t('memory.moves', { n: moves })}</span>
            <span className="pill-count tabular-nums"><Clock size={14} className="text-blood" />{elapsed}s</span>
            <span className="pill-count"><Target size={14} className="text-blood" />{matched.length}/{pairs}</span>
            <button className="btn btn-ghost btn-sm" onClick={deal}><RotateCcw size={14} />{t('tier.reset')}</button>
          </div>
        )} />

      {error && <div className="card mx-auto max-w-xl p-8 text-center"><p className="font-semibold">{t('music.offline')}</p><button className="btn btn-primary mt-5" onClick={deal}>{t('common.retry')}</button></div>}
      {!error && !cards && <div className="grid place-items-center py-24 text-mute"><Spinner className="size-8" /><p className="mt-3 text-sm">{t('music.loading')}</p></div>}

      {cards && !done && (
        <>
          <p className="mb-4 text-sm text-mute">{t('memory.how')}</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
            {cards.map((c) => <Card key={c.id} card={c} open={open.includes(c.id)} matched={matched.includes(c.pair)} onClick={() => flip(c)} />)}
          </div>
          <p className="mt-6 text-center text-[11px] text-mute">{t('music.credit')} <a href="https://www.deezer.com" target="_blank" rel="noopener noreferrer" className="font-bold underline">Deezer</a></p>
        </>
      )}

      {done && (
        <ResultCard kicker={tx(game.title)} headline={t(done.moves === pairs ? 'memory.perfect' : done.moves <= pairs + 4 ? 'result.great' : 'result.ok')}
          value={done.score} unit={t('common.pts')} celebrate result={saved} onAgain={deal}
          stats={[[t('memory.movesLabel'), done.moves, Footprints], [t('memory.time'), `${done.secs}s`, Clock], [t('memory.best'), best ?? done.score, Target]]}
          shareText={t('memory.share', { moves: done.moves, secs: done.secs })} />
      )}
    </div>
  );
}
